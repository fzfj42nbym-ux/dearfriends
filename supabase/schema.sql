-- ============================================================================
--  Dear Friends · настройка приватного клуба на Supabase
--  Куда: Supabase → SQL Editor → New query → вставить ВЕСЬ файл → Run
--  Повторный запуск сохраняет данные и обновляет правила доступа.
-- ============================================================================

-- 1. УЧАСТНИКИ КЛУБА (белый список email — «вход для своих»)
create table if not exists public.members (
  email text primary key,
  name  text,
  created_at timestamptz not null default now()
);
alter table public.members enable row level security;

-- 2. Функция «я участник?» — на неё опираются все правила доступа ниже.
--    Человек может войти с любым email, но данные видит только тот,
--    чей email добавлен в members.
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (
     select 1 from public.members
     where lower(email) = lower(auth.jwt() ->> 'email')
   ) $$;

-- Каждый видит только свою строку в members (чужие почты не светятся).
do $$ begin
  create policy "member sees self" on public.members
    for select to authenticated
    using (lower(email) = lower(auth.jwt() ->> 'email'));
exception when duplicate_object then null; end $$;

-- 3. АНОНСЫ встреч
create table if not exists public.events (
  id    bigint generated always as identity primary key,
  title text not null,
  date  date not null,
  place text,
  by    text,
  created_at timestamptz not null default now()
);
alter table public.events enable row level security;
do $$ begin
  create policy "events read" on public.events
    for select to authenticated using (public.is_member());
  create policy "events add" on public.events
    for insert to authenticated with check (public.is_member());
  create policy "events del own" on public.events
    for delete to authenticated using (by = auth.jwt() ->> 'email');
exception when duplicate_object then null; end $$;

-- 4. ЧАТ
create table if not exists public.chat (
  id   bigint generated always as identity primary key,
  name text not null,
  text text not null,
  ts   bigint not null default (extract(epoch from now()) * 1000)::bigint
);
alter table public.chat enable row level security;
do $$ begin
  create policy "chat read" on public.chat
    for select to authenticated using (public.is_member());
  create policy "chat add" on public.chat
    for insert to authenticated with check (public.is_member());
exception when duplicate_object then null; end $$;

-- 5. ПОМОЩЬ И СБОРЫ: просьбы + отклики «могу помочь»
create table if not exists public.help (
  id     bigint generated always as identity primary key,
  title  text not null,
  text   text,
  urgent boolean not null default false,
  by     text,
  ts     timestamptz not null default now()
);
alter table public.help enable row level security;
do $$ begin
  create policy "help read" on public.help
    for select to authenticated using (public.is_member());
  create policy "help add" on public.help
    for insert to authenticated with check (public.is_member());
  create policy "help del own" on public.help
    for delete to authenticated using (by = auth.jwt() ->> 'email');
exception when duplicate_object then null; end $$;

create table if not exists public.help_resp (
  help_id bigint not null references public.help(id) on delete cascade,
  email   text not null,
  primary key (help_id, email)
);
alter table public.help_resp enable row level security;
do $$ begin
  create policy "resp read" on public.help_resp
    for select to authenticated using (public.is_member());
  create policy "resp add own" on public.help_resp
    for insert to authenticated with check (
      public.is_member() and lower(email) = lower(auth.jwt() ->> 'email'));
  create policy "resp del own" on public.help_resp
    for delete to authenticated using (lower(email) = lower(auth.jwt() ->> 'email'));
exception when duplicate_object then null; end $$;

-- 6. ФОТО: приватный бакет хранилища + таблица-учёт
create table if not exists public.photos (
  id   bigint generated always as identity primary key,
  path text not null,
  by   text,
  ts   bigint not null default (extract(epoch from now()) * 1000)::bigint
);
alter table public.photos enable row level security;
do $$ begin
  create policy "photos read" on public.photos
    for select to authenticated using (public.is_member());
  create policy "photos add" on public.photos
    for insert to authenticated with check (public.is_member());
exception when duplicate_object then null; end $$;

insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

do $$ begin
  create policy "bucket photos read" on storage.objects
    for select to authenticated
    using (bucket_id = 'photos' and public.is_member());
  create policy "bucket photos write" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'photos' and public.is_member());
exception when duplicate_object then null; end $$;

-- 7. ОНЛАЙН-ОБНОВЛЕНИЯ (чат/события появляются без перезагрузки)
do $$ begin alter publication supabase_realtime add table public.chat;   exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.events; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.help;   exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.photos; exception when duplicate_object then null; end $$;

-- 8. ПРИГЛАСИТЬ ДРУЗЕЙ: добавьте реальные адреса в public.members вручную.
--    Демо-участники больше не создаются.

-- ============================================================================
-- 9. МЕССЕНДЖЕР: личные диалоги, группы, реакции.
--    Переписка видна только её участникам — даже из БД чужие чаты не вытащить.
-- ============================================================================

-- Персонаж-аватар участника (ключ из index.html: kazar, alice, misha, diana,
-- artemiy, marina, khariton, natasha, yulia, nikita, lena, kira, dima,
-- sasha, vitya, vova, jenya).
alter table public.members add column if not exists char text;

-- Участники клуба видят адресную книгу (нужно, чтобы добавлять друзей в чаты)
drop policy if exists "member sees self" on public.members;
do $$ begin
  create policy "members read" on public.members
    for select to authenticated using (public.is_member());
exception when duplicate_object then null; end $$;

create table if not exists public.conversations (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null check (kind in ('dm','group')),
  title      text,
  pair_key   text unique,               -- 'a@x|b@x' — защита от дублей личных чатов
  created_by text,
  created_at timestamptz not null default now()
);
alter table public.conversations enable row level security;

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  email           text not null,
  joined_at       timestamptz not null default now(),
  primary key (conversation_id, email)
);
alter table public.conversation_members enable row level security;

create table if not exists public.messages (
  id             bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  author_email   text not null,
  author_name    text not null,
  text           text not null,
  ts             bigint not null default (extract(epoch from now()) * 1000)::bigint
);
alter table public.messages enable row level security;

create table if not exists public.message_reactions (
  message_id bigint not null references public.messages(id) on delete cascade,
  email      text not null,
  emoji      text not null,
  primary key (message_id, email, emoji)
);
alter table public.message_reactions enable row level security;

-- «я в этой переписке?» — security definer, чтобы политика не ссылалась на
-- саму себя и не зацикливалась
create or replace function public.in_conversation(cid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (
     select 1 from public.conversation_members
     where conversation_id = cid
       and lower(email) = lower(auth.jwt() ->> 'email')
   ) $$;

-- Создание переписки и первого состава — только атомарно через RPC ниже.
-- Иначе RETURNING упирается в приватную read-политику до добавления участников.
drop policy if exists "conv create" on public.conversations;
do $$ begin
  create policy "conv read" on public.conversations
    for select to authenticated
    using (public.is_member() and public.in_conversation(id));
  create policy "conv del own" on public.conversations
    for delete to authenticated using (created_by = auth.jwt() ->> 'email');
exception when duplicate_object then null; end $$;

drop policy if exists "cm add" on public.conversation_members;
do $$ begin
  create policy "cm read" on public.conversation_members
    for select to authenticated
    using (public.is_member() and public.in_conversation(conversation_id));
  create policy "cm del self" on public.conversation_members
    for delete to authenticated
    using (lower(email) = lower(auth.jwt() ->> 'email'));
exception when duplicate_object then null; end $$;

-- RPC создаёт переписку и всех участников в одной транзакции. Публичный клиент
-- не назначает created_by/pair_key и не может добавить себя в чужую переписку.
create or replace function public.create_conversation(
  p_kind text,
  p_title text default null,
  p_emails text[] default '{}'::text[]
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  caller_email text := lower(btrim(coalesce(auth.jwt() ->> 'email', '')));
  participant_emails text[];
  existing_emails text[];
  result_id uuid;
  dm_key text;
  group_title text;
begin
  if caller_email = '' or not public.is_member() then
    raise exception using errcode = '42501', message = 'Вход доступен только участникам клуба';
  end if;
  if p_kind is null or p_kind not in ('dm', 'group') then
    raise exception using errcode = '22023', message = 'Неизвестный вид переписки';
  end if;
  if coalesce(cardinality(p_emails), 0) > 99 or exists (
    select 1 from unnest(p_emails) as requested(email)
    where email is null or btrim(email) = ''
  ) then
    raise exception using errcode = '22023', message = 'Некорректный список участников';
  end if;

  select array_agg(email order by email) into participant_emails
  from (
    select distinct lower(btrim(email)) as email
    from unnest(array_append(coalesce(p_emails, '{}'::text[]), caller_email)) as requested(email)
  ) as normalized;

  if cardinality(participant_emails) < 2 or
     (p_kind = 'dm' and cardinality(participant_emails) <> 2) then
    raise exception using errcode = '22023', message = 'Выберите участников переписки';
  end if;
  if exists (
    select 1 from unnest(participant_emails) as requested(email)
    where not exists (
      select 1 from public.members as member where lower(member.email) = requested.email
    )
  ) then
    raise exception using errcode = '22023', message = 'Можно пригласить только участников клуба';
  end if;

  if p_kind = 'group' then
    group_title := btrim(coalesce(p_title, ''));
    if char_length(group_title) not between 1 and 80 then
      raise exception using errcode = '22023', message = 'Название группы: от 1 до 80 символов';
    end if;
  else
    dm_key := array_to_string(participant_emails, '|');
  end if;

  insert into public.conversations (kind, title, pair_key, created_by)
  values (p_kind, group_title, dm_key, caller_email)
  on conflict (pair_key) do nothing
  returning id into result_id;

  if result_id is null then
    -- Конкурирующий запрос мог уже создать тот же DM. Уникальный pair_key
    -- сериализует вставки; чужую переписку этот путь не раскрывает.
    select conversation.id into result_id
    from public.conversations as conversation
    where conversation.pair_key = dm_key and conversation.kind = 'dm'
      and public.in_conversation(conversation.id);
    if result_id is null then
      raise exception using errcode = '42501', message = 'Эта переписка недоступна';
    end if;
    select array_agg(distinct lower(member.email) order by lower(member.email))
    into existing_emails
    from public.conversation_members as member
    where member.conversation_id = result_id;
    if existing_emails is distinct from participant_emails then
      raise exception using errcode = '42501', message = 'Состав переписки не совпадает';
    end if;
    return result_id;
  end if;

  insert into public.conversation_members (conversation_id, email)
  select result_id, email from unnest(participant_emails) as participant(email);
  return result_id;
end;
$$;
revoke all on function public.create_conversation(text, text, text[]) from public, anon;
grant execute on function public.create_conversation(text, text, text[]) to authenticated;

do $$ begin
  create policy "msg read" on public.messages
    for select to authenticated
    using (public.is_member() and public.in_conversation(conversation_id));
  create policy "msg add" on public.messages
    for insert to authenticated
    with check (public.is_member() and public.in_conversation(conversation_id)
                and author_email = auth.jwt() ->> 'email');
  create policy "msg del own" on public.messages
    for delete to authenticated using (author_email = auth.jwt() ->> 'email');
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "rx read" on public.message_reactions
    for select to authenticated
    using (public.is_member() and exists (
      select 1 from public.messages m
      where m.id = message_id and public.in_conversation(m.conversation_id)));
  create policy "rx add" on public.message_reactions
    for insert to authenticated
    with check (lower(email) = lower(auth.jwt() ->> 'email') and exists (
      select 1 from public.messages m
      where m.id = message_id and public.in_conversation(m.conversation_id)));
  create policy "rx del own" on public.message_reactions
    for delete to authenticated
    using (lower(email) = lower(auth.jwt() ->> 'email'));
exception when duplicate_object then null; end $$;

do $$ begin alter publication supabase_realtime add table public.conversations;        exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.conversation_members; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.messages;             exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.message_reactions;    exception when duplicate_object then null; end $$;

-- ============================================================================
-- 10. БИБЛИОТЕКА: фильмы, сериалы, книги и игры; оценки и общая полка.
--     Каталог приватный. Каждую оценку меняет только её автор, выдача экземпляра
--     проходит через атомарный RPC: одну книгу нельзя одновременно взять вдвоём.
-- ============================================================================
create table if not exists public.library_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  title text not null check (title = btrim(title) and char_length(title) between 1 and 120),
  creator text not null default '' check (char_length(creator) <= 120),
  blurb text not null default '' check (char_length(blurb) <= 600),
  genre text not null default '' check (char_length(genre) <= 40),
  duration_minutes integer check (duration_minutes between 1 and 10000),
  players_min integer check (players_min between 1 and 30),
  players_max integer check (players_max between 1 and 30),
  shareable boolean not null default false,
  -- История каталога остаётся при выходе автора из клуба; вставку проверяет RLS.
  added_by text not null,
  created_at timestamptz not null default now(),
  check (players_min is null or players_max is null or players_max >= players_min)
);
alter table public.library_items enable row level security;

-- Обновление уже установленной библиотеки из трёх категорий. CREATE IF NOT
-- EXISTS не меняет прежний CHECK, поэтому заменяем его явно и атомарно.
-- Старый CHECK выдачи получил имя library_items_check; проверка колонок
-- отличает его от одноимённого ограничения диапазона игроков в новой таблице.
do $$ begin
  if exists (
    select 1 from pg_catalog.pg_constraint as restriction
    where restriction.conrelid = 'public.library_items'::regclass
      and restriction.conname = 'library_items_check'
      and restriction.contype = 'c'
      and cardinality(restriction.conkey) = 2
      and restriction.conkey @> array[
        (select attnum from pg_catalog.pg_attribute
         where attrelid = 'public.library_items'::regclass and attname = 'kind'),
        (select attnum from pg_catalog.pg_attribute
         where attrelid = 'public.library_items'::regclass and attname = 'shareable')
      ]
  ) then
    alter table public.library_items drop constraint library_items_check;
  end if;
  alter table public.library_items
    drop constraint if exists library_items_kind_check,
    drop constraint if exists library_items_shareable_check,
    add constraint library_items_kind_check
      check (kind in ('movie', 'series', 'book', 'game')),
    add constraint library_items_shareable_check
      check (not shareable or kind in ('book', 'game'));
end $$;

create table if not exists public.library_marks (
  item_id uuid not null references public.library_items(id) on delete cascade,
  email text not null references public.members(email) on delete cascade,
  status text check (status in ('want', 'doing', 'done')),
  rating integer check (rating between 1 and 5),
  review text not null default '' check (char_length(review) <= 600),
  updated_at timestamptz not null default now(),
  primary key (item_id, email)
);
-- Даже при случайных двух записях email в allowlist регистр не удваивает голос.
create unique index if not exists library_marks_one_vote
  on public.library_marks (item_id, lower(email));
alter table public.library_marks enable row level security;

create table if not exists public.library_loans (
  item_id uuid primary key references public.library_items(id) on delete cascade,
  borrower_email text not null references public.members(email) on delete cascade,
  borrowed_at timestamptz not null default now()
);
alter table public.library_loans enable row level security;

-- Явные grants не зависят от Supabase default privileges. Запись выдач закрыта
-- даже при прежних широких grants: изменять её может только RPC ниже.
revoke all on public.library_items, public.library_marks, public.library_loans
  from public, anon, authenticated;
grant select, insert on public.library_items to authenticated;
grant select, insert, update, delete on public.library_marks to authenticated;
grant select on public.library_loans to authenticated;

drop policy if exists "library items read" on public.library_items;
create policy "library items read" on public.library_items
  for select to authenticated using (public.is_member());
drop policy if exists "library items add own" on public.library_items;
create policy "library items add own" on public.library_items
  for insert to authenticated with check (
    public.is_member() and lower(added_by) = lower(auth.jwt() ->> 'email'));

drop policy if exists "library marks read" on public.library_marks;
create policy "library marks read" on public.library_marks
  for select to authenticated using (public.is_member());
drop policy if exists "library marks add own" on public.library_marks;
create policy "library marks add own" on public.library_marks
  for insert to authenticated with check (
    public.is_member() and lower(email) = lower(auth.jwt() ->> 'email'));
drop policy if exists "library marks update own" on public.library_marks;
create policy "library marks update own" on public.library_marks
  for update to authenticated
  using (public.is_member() and lower(email) = lower(auth.jwt() ->> 'email'))
  with check (public.is_member() and lower(email) = lower(auth.jwt() ->> 'email'));
drop policy if exists "library marks delete own" on public.library_marks;
create policy "library marks delete own" on public.library_marks
  for delete to authenticated
  using (public.is_member() and lower(email) = lower(auth.jwt() ->> 'email'));

drop policy if exists "library loans read" on public.library_loans;
create policy "library loans read" on public.library_loans
  for select to authenticated using (public.is_member());

create or replace function public.library_mark_timestamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := pg_catalog.clock_timestamp();
  return new;
end;
$$;
drop trigger if exists library_mark_timestamp on public.library_marks;
create trigger library_mark_timestamp before update on public.library_marks
  for each row execute function public.library_mark_timestamp();

create or replace function public.borrow_library_item(p_item uuid, p_action text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  caller_email text;
  selected_item public.library_items%rowtype;
  holder_email text;
begin
  if not public.is_member() then
    raise exception using errcode = '42501', message = 'Библиотека доступна только участникам клуба';
  end if;
  select member.email into caller_email from public.members as member
    where lower(member.email) = lower(auth.jwt() ->> 'email')
    order by member.email limit 1;
  if caller_email is null then
    raise exception using errcode = '42501', message = 'Не удалось определить участника';
  end if;
  if p_action is null or p_action not in ('borrow', 'return') or p_item is null then
    raise exception using errcode = '22023', message = 'Неизвестное действие с экземпляром';
  end if;

  -- Lock общей карточки сериализует borrow и return, в том числе когда выдачи
  -- ещё нет. Уникального item_id недостаточно для безопасной пары borrow/return.
  select * into selected_item from public.library_items where id = p_item for update;
  if not found then
    raise exception using errcode = '22023', message = 'Карточка не найдена';
  end if;
  if not selected_item.shareable or selected_item.kind not in ('book', 'game') then
    raise exception using errcode = '55000', message = 'Этот экземпляр не на общей полке';
  end if;
  select borrower_email into holder_email from public.library_loans where item_id = p_item;
  if p_action = 'borrow' then
    if holder_email is not null then
      raise exception using errcode = '55000', message = 'Экземпляр уже у друга';
    end if;
    insert into public.library_loans(item_id, borrower_email) values (p_item, caller_email);
  else
    if holder_email is null then
      raise exception using errcode = '55000', message = 'Экземпляр уже на полке';
    end if;
    if lower(holder_email) <> lower(caller_email)
       and lower(selected_item.added_by) <> lower(caller_email) then
      raise exception using errcode = '42501', message = 'Вернуть может получатель или владелец экземпляра';
    end if;
    delete from public.library_loans where item_id = p_item;
  end if;
end;
$$;
revoke all on function public.borrow_library_item(uuid, text) from public, anon;
grant execute on function public.borrow_library_item(uuid, text) to authenticated;

do $$ begin alter publication supabase_realtime add table public.library_items; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.library_marks; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.library_loans; exception when duplicate_object then null; end $$;

-- ============================================================================
-- 11. ДНИ РОЖДЕНИЯ: совместимо с GitHub main; участник меняет только свою дату.
--     RLS ограничивает строку, column grant — поле. Имя, почта и герой этим
--     экраном не редактируются, даже при прежних широких Supabase grants.
-- ============================================================================
alter table public.members add column if not exists birthday date;
revoke update on public.members from public, anon, authenticated;
revoke update (email, name, created_at, char, birthday) on public.members
  from public, anon, authenticated;
grant select on public.members to authenticated;
grant update (birthday) on public.members to authenticated;

drop policy if exists "member update self" on public.members;
create policy "member update self" on public.members
  for update to authenticated
  using (public.is_member() and lower(email) = lower(auth.jwt() ->> 'email'))
  with check (public.is_member() and lower(email) = lower(auth.jwt() ->> 'email'));

-- ============================================================================
-- 12. ЧЕЛЛЕНДЖИ: вызовы и участие; сохраняем таблицы и ключи уже выпущенного main.
-- ============================================================================
create table if not exists public.challenges (
  id    bigint generated always as identity primary key,
  title text not null,
  text  text,
  until date,
  by    text,
  ts    timestamptz not null default now()
);
create table if not exists public.challenge_join (
  challenge_id bigint not null references public.challenges(id) on delete cascade,
  email text not null,
  primary key (challenge_id, email)
);
alter table public.challenges enable row level security;
alter table public.challenge_join enable row level security;
revoke all on public.challenges, public.challenge_join from public, anon, authenticated;
grant select, insert, delete on public.challenges, public.challenge_join to authenticated;

-- Заменяем старые политики явно: CREATE IF NOT EXISTS не исправляет ранее
-- установленный permissive INSERT, позволявший подставить чужое поле by.
drop policy if exists "chal read" on public.challenges;
create policy "chal read" on public.challenges
  for select to authenticated using (public.is_member());
drop policy if exists "chal add" on public.challenges;
create policy "chal add" on public.challenges
  for insert to authenticated with check (
    public.is_member() and lower(by) = lower(auth.jwt() ->> 'email'));
drop policy if exists "chal del own" on public.challenges;
create policy "chal del own" on public.challenges
  for delete to authenticated using (
    public.is_member() and lower(by) = lower(auth.jwt() ->> 'email'));

drop policy if exists "cjoin read" on public.challenge_join;
create policy "cjoin read" on public.challenge_join
  for select to authenticated using (public.is_member());
drop policy if exists "cjoin add" on public.challenge_join;
create policy "cjoin add" on public.challenge_join
  for insert to authenticated with check (
    public.is_member() and lower(email) = lower(auth.jwt() ->> 'email'));
drop policy if exists "cjoin del own" on public.challenge_join;
create policy "cjoin del own" on public.challenge_join
  for delete to authenticated using (
    public.is_member() and lower(email) = lower(auth.jwt() ->> 'email'));

-- ============================================================================
-- 13. ЧЕКИ: сумма, комментарий и путь к снимку в прежнем приватном бакете photos.
-- ============================================================================
create table if not exists public.receipts (
  id     bigint generated always as identity primary key,
  amount numeric(10,2) not null check (amount >= 0),
  note   text,
  path   text,
  by     text not null,
  ts     bigint not null default (extract(epoch from now()) * 1000)::bigint
);
alter table public.receipts enable row level security;
revoke all on public.receipts from public, anon, authenticated;
grant select, insert, delete on public.receipts to authenticated;

drop policy if exists "rc read" on public.receipts;
create policy "rc read" on public.receipts
  for select to authenticated using (public.is_member());
drop policy if exists "rc add" on public.receipts;
create policy "rc add" on public.receipts
  for insert to authenticated with check (
    public.is_member() and lower(by) = lower(auth.jwt() ->> 'email')
    and amount > 0 and amount < 100000000);
drop policy if exists "rc del own" on public.receipts;
create policy "rc del own" on public.receipts
  for delete to authenticated using (
    public.is_member() and lower(by) = lower(auth.jwt() ->> 'email'));

-- ============================================================================
-- 14. ФОНД: учёт взносов. Это записи клуба, не банковские переводы.
--     В выпущенной схеме amount мог быть отрицательным. Старые движения не
--     удаляем и не добавляем CHECK, который сломал бы повторный запуск.
--     Новый интерфейс и INSERT разрешают только положительный конечный взнос.
-- ============================================================================
create table if not exists public.fund (
  id     bigint generated always as identity primary key,
  amount numeric(10,2) not null,
  note   text,
  by     text not null,
  ts     bigint not null default (extract(epoch from now()) * 1000)::bigint
);
alter table public.fund enable row level security;
revoke all on public.fund from public, anon, authenticated;
grant select, insert, delete on public.fund to authenticated;

drop policy if exists "fund read" on public.fund;
create policy "fund read" on public.fund
  for select to authenticated using (public.is_member());
drop policy if exists "fund add" on public.fund;
create policy "fund add" on public.fund
  for insert to authenticated with check (
    public.is_member() and lower(by) = lower(auth.jwt() ->> 'email')
    and amount > 0 and amount < 100000000);
drop policy if exists "fund del own" on public.fund;
create policy "fund del own" on public.fund
  for delete to authenticated using (
    public.is_member() and lower(by) = lower(auth.jwt() ->> 'email'));

-- Явные privileges identity-последовательностей не зависят от default grants.
do $$ declare
  table_name text;
  identity_sequence text;
begin
  foreach table_name in array array['challenges', 'receipts', 'fund'] loop
    identity_sequence := pg_get_serial_sequence('public.' || table_name, 'id');
    if identity_sequence is not null then
      execute format('revoke all on sequence %s from public, anon, authenticated', identity_sequence);
      execute format('grant usage on sequence %s to authenticated', identity_sequence);
    end if;
  end loop;
end $$;

do $$ begin alter publication supabase_realtime add table public.members; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.challenges; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.challenge_join; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.receipts; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.fund; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.help_resp; exception when duplicate_object then null; end $$;
-- Shared wish lists, fund payments and authenticated apartment lights.
alter table public.receipts add column if not exists from_fund boolean not null default false;

create table if not exists public.club_wishes (
 id uuid primary key default gen_random_uuid(),
 owner text not null default lower(auth.jwt()->>'email') references public.members(email) on update cascade on delete cascade,
 body text not null check(length(btrim(body)) between 1 and 240),
 done boolean not null default false,
 created_at timestamptz not null default now()
);
create index if not exists club_wishes_owner_date on public.club_wishes(owner,created_at desc);
alter table public.club_wishes enable row level security;
revoke all on public.club_wishes from public,anon,authenticated;
grant select,delete,insert(body),update(body,done) on public.club_wishes to authenticated;
do $$ begin
 create policy wish_read on public.club_wishes for select to authenticated using ((select public.is_member()));
 create policy wish_own on public.club_wishes for all to authenticated
 using (owner=(select lower(auth.jwt()->>'email')) and (select public.is_member()))
 with check (owner=(select lower(auth.jwt()->>'email')) and (select public.is_member()));
exception when duplicate_object then null;end $$;

create table if not exists public.club_lights (
 owner text primary key references public.members(email) on update cascade on delete cascade,
 touched timestamptz not null default now()
);
alter table public.club_lights enable row level security;
revoke all on public.club_lights from public,anon,authenticated;
grant select,insert(owner),update(owner) on public.club_lights to authenticated;
do $$ begin
 create policy light_read on public.club_lights for select to authenticated using ((select public.is_member()) and touched>now()-interval '90 seconds');
 create policy light_self on public.club_lights for all to authenticated
 using (owner=(select lower(auth.jwt()->>'email')) and (select public.is_member()))
 with check (owner=(select lower(auth.jwt()->>'email')) and (select public.is_member()));
exception when duplicate_object then null;end $$;
create or replace function public.touch_club_light() returns trigger language plpgsql set search_path='' as $$
begin new.touched=now();return new;end $$;
revoke all on function public.touch_club_light() from public,anon,authenticated;
create or replace trigger touch_light before update or insert on public.club_lights for each row execute function public.touch_club_light();
do $$ begin alter publication supabase_realtime add table public.club_wishes; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.club_lights; exception when duplicate_object then null; end $$;

-- 16. Web Push (hosted Supabase with pg_net).
create extension if not exists pg_net with schema extensions;
create table if not exists public.push_keys (
 singleton boolean primary key default true check(singleton),
 pub text not null, secret text not null
);
create table if not exists public.push_devices (
 endpoint text primary key check(length(endpoint) between 32 and 2048 and endpoint ~ '^https://(web[.]push[.]apple[.]com|fcm[.]googleapis[.]com|updates[.]push[.]services[.]mozilla[.]com|[a-z0-9-]+[.]notify[.]windows[.]com)/'),
 owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
 p256dh text not null check(length(p256dh) between 86 and 90),
 auth_key text not null check(length(auth_key) between 20 and 24)
);
create index if not exists push_owner on public.push_devices(owner);
create table if not exists public.push_jobs (
 id uuid primary key default gen_random_uuid(),
 kind text not null, actor uuid not null, thread uuid,
 created_at timestamptz not null default now()
);
alter table public.push_keys enable row level security;
alter table public.push_devices enable row level security;
alter table public.push_jobs enable row level security;
revoke all on public.push_keys, public.push_devices, public.push_jobs from public,anon,authenticated;
grant select,insert on public.push_keys to service_role;
grant select,delete on public.push_devices,public.push_jobs to service_role;
grant select,insert,delete on public.push_devices to authenticated;
create or replace function public.limit_push_devices() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtext(new.owner::text));
 if (select count(*) from public.push_devices where owner=new.owner)>=10 then
   raise exception 'Device limit reached';
 end if;
 return new;
end $$;
revoke all on function public.limit_push_devices() from public,anon,authenticated;
create or replace trigger limit_push before insert on public.push_devices for each row execute function public.limit_push_devices();
drop policy if exists own_push on public.push_devices;
create policy own_push on public.push_devices to authenticated
 using (owner=(select auth.uid()) and (select public.is_member()))
 with check (owner=(select auth.uid()) and (select public.is_member()));

create or replace function public.consume_push(job uuid)
returns table(kind text,endpoint text,p256dh text,auth_key text)
language sql security definer set search_path='' as $$
 with j as (delete from public.push_jobs where id=job returning *)
 select j.kind,d.endpoint,d.p256dh,d.auth_key from j
 join public.push_devices d on ((j.kind='test')=(d.owner=j.actor))
 join auth.users u on u.id=d.owner
 join public.members m on lower(m.email)=lower(u.email)
 where j.created_at>now()-interval '5 minutes'
 and (j.kind<>'messages' or exists (
  select from public.conversation_members c where c.conversation_id=j.thread and lower(c.email)=lower(u.email)
 ));
$$;
revoke all on function public.consume_push(uuid) from public,anon,authenticated;
grant execute on function public.consume_push(uuid) to service_role;

create or replace function public.dispatch_push() returns trigger
language plpgsql security definer set search_path='' as $$
declare ticket uuid; thread_id uuid; sender uuid:=auth.uid();
begin
 if sender is null or not exists(select from public.push_devices where owner<>sender) then return new; end if;
 if tg_table_name='messages' then thread_id:=new.conversation_id; end if;
 delete from public.push_jobs where created_at<now()-interval '5 minutes';
 insert into public.push_jobs(kind,actor,thread) values(tg_table_name,sender,thread_id) returning id into ticket;
 perform net.http_post(url:='https://dlvjdnligiizwnpibwin.supabase.co/functions/v1/club-push',
   body:=jsonb_build_object('job',ticket),timeout_milliseconds:=15000);
 return new;
exception when others then
 raise warning 'Push dispatch failed (%)',sqlstate;
 return new;
end $$;
revoke all on function public.dispatch_push() from public,anon,authenticated;
do $$ declare t text; begin
 foreach t in array array['chat','messages','events','help'] loop
  execute format('create or replace trigger club_push after insert on public.%I for each row execute function public.dispatch_push()',t);
 end loop;
end $$;

-- Test only the caller's own devices. No caller-supplied payload or recipient.
create or replace function public.test_my_push() returns void
language plpgsql security definer set search_path='' as $$
declare ticket uuid;
begin
 if not public.is_member() or not exists(select from public.push_devices where owner=auth.uid()) then
  raise exception 'No subscription';
 end if;
 insert into public.push_jobs(kind,actor) values('test',auth.uid()) returning id into ticket;
 perform net.http_post(url:='https://dlvjdnligiizwnpibwin.supabase.co/functions/v1/club-push',
   body:=jsonb_build_object('job',ticket),timeout_milliseconds:=15000);
end $$;
revoke all on function public.test_my_push() from public,anon,authenticated;
grant execute on function public.test_my_push() to authenticated;

-- ============================================================================
-- 17. ЧАТ V6: никнеймы, приватные вложения и удаление сообщений.
-- ============================================================================
begin;

alter table public.members add column if not exists nickname text;
alter table public.members drop constraint if exists members_chat_nickname_format;
alter table public.members add constraint members_chat_nickname_format check (
  nickname is null or (nickname = btrim(nickname) and char_length(nickname) between 1 and 32
                       and nickname !~ '[[:cntrl:]]'));
grant update (nickname) on public.members to authenticated;

-- Старые сообщения не сопоставляем с авторами по имени: одинаковые имена возможны.
alter table public.chat add column if not exists author_email text;
alter table public.chat alter column author_email set default lower(auth.jwt() ->> 'email');
alter table public.chat add column if not exists attachments jsonb not null default '[]';
alter table public.messages add column if not exists attachments jsonb not null default '[]';

insert into storage.buckets(id, name, public, file_size_limit)
values ('chat-files', 'chat-files', false, 26214400)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

create table if not exists public.message_hides (
  scope text not null,
  message_id bigint not null check (message_id > 0),
  email text not null default lower(auth.jwt() ->> 'email'),
  primary key (email, scope, message_id),
  check (scope = 'all' or scope ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$')
);
alter table public.message_hides enable row level security;
revoke all on public.message_hides from public, anon, authenticated;
grant select on public.message_hides to authenticated;
grant insert (scope, message_id) on public.message_hides to authenticated;

drop policy if exists "chat v6 hides own" on public.message_hides;
create policy "chat v6 hides own" on public.message_hides for select to authenticated
using (email = lower(auth.jwt() ->> 'email') and public.is_member());
drop policy if exists "chat v6 hide visible" on public.message_hides;
create policy "chat v6 hide visible" on public.message_hides for insert to authenticated
with check (
  email = lower(auth.jwt() ->> 'email') and public.is_member() and
  (case when scope = 'all' then
     exists (select from public.chat c where c.id = message_id)
   else
     exists (select from public.messages m where m.id = message_id and m.conversation_id::text = scope)
   end)
);

-- SQL guard reads the objects already uploaded by the caller before the parent
-- message is visible. The trigger is not executable by the API role.
create schema if not exists club_internal;
revoke all on schema club_internal from public, anon, authenticated;
-- Keep a spent path even after the message is deleted, so that deleting for
-- everyone revokes access without permitting the same object to be reattached.
create table if not exists club_internal.chat_file_claims (
  path text primary key
);
revoke all on club_internal.chat_file_claims from public, anon, authenticated;
insert into club_internal.chat_file_claims(path)
select attachment ->> 'path'
from (select attachments from public.chat union all select attachments from public.messages) as existing
cross join lateral jsonb_array_elements(existing.attachments) as parts(attachment)
where jsonb_typeof(attachment -> 'path') = 'string'
on conflict do nothing;
create or replace function club_internal.chat_attachment_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  item jsonb; scope text; sender text; path text; bytes numeric;
  seen text[] := array[]::text[];
begin
  if jsonb_typeof(new.attachments) is distinct from 'array' then
    raise exception using errcode = '22023', message = 'Некорректный список вложений';
  end if;
  if jsonb_array_length(new.attachments) > 5 then
    raise exception using errcode = '22023', message = 'Не больше 5 вложений';
  end if;
  if jsonb_array_length(new.attachments) = 0 then return new; end if;
  if tg_table_name = 'chat' then scope := 'all'; else scope := new.conversation_id::text; end if;
  sender := lower(new.author_email);
  if sender is null or sender <> lower(auth.jwt() ->> 'email') or not public.is_member() then
    raise exception using errcode = '42501', message = 'Вложения доступны только отправителю';
  end if;
  for item in select value from jsonb_array_elements(new.attachments) loop
    if jsonb_typeof(item) is distinct from 'object' or
       jsonb_typeof(item -> 'path') is distinct from 'string' or
       jsonb_typeof(item -> 'name') is distinct from 'string' or
       jsonb_typeof(item -> 'type') is distinct from 'string' or
       jsonb_typeof(item -> 'size') is distinct from 'number' then
      raise exception using errcode = '22023', message = 'Некорректное вложение';
    end if;
    path := item ->> 'path';
    bytes := (item ->> 'size')::numeric;
    if split_part(path, '/', 1) <> sender or split_part(path, '/', 2) <> scope or
       split_part(path, '/', 3) !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' or
       length(path) - length(replace(path, '/', '')) <> 2 or path = any(seen) or
       char_length(btrim(item ->> 'name')) not between 1 and 255 or
       (item ->> 'name') ~ '[[:cntrl:]]' or
       (item ->> 'type') !~ '^[a-zA-Z0-9][a-zA-Z0-9.+_-]{0,62}/[a-zA-Z0-9][a-zA-Z0-9.+_-]{0,95}$' or
       bytes <> trunc(bytes) or bytes not between 1 and 26214400 or
       not exists (select from storage.objects o where o.bucket_id = 'chat-files' and o.name = path
                   and o.owner_id = auth.uid()::text and o.metadata ->> 'size' = bytes::bigint::text
                   and lower(o.metadata ->> 'mimetype') = lower(item ->> 'type')) then
      raise exception using errcode = '22023', message = 'Не удалось подтвердить вложение';
    end if;
    insert into club_internal.chat_file_claims(path) values (path) on conflict do nothing;
    if not found then
      raise exception using errcode = '22023', message = 'Вложение уже использовано';
    end if;
    seen := array_append(seen, path);
  end loop;
  return new;
end $$;
revoke all on function club_internal.chat_attachment_guard() from public, anon, authenticated;
drop trigger if exists chat_v6_attachment_guard on public.chat;
create trigger chat_v6_attachment_guard before insert on public.chat
for each row execute function club_internal.chat_attachment_guard();
drop trigger if exists chat_v6_attachment_guard on public.messages;
create trigger chat_v6_attachment_guard before insert on public.messages
for each row execute function club_internal.chat_attachment_guard();

revoke update on public.chat, public.messages from public, anon, authenticated;
grant select, insert, delete on public.chat, public.messages to authenticated;

drop policy if exists "chat read" on public.chat;
create policy "chat read" on public.chat for select to authenticated using (
  public.is_member() and not exists (select from public.message_hides h where
    h.email = lower(auth.jwt() ->> 'email') and h.scope = 'all' and h.message_id = chat.id)
);
drop policy if exists "chat add" on public.chat;
create policy "chat add" on public.chat for insert to authenticated with check (
  public.is_member() and author_email = lower(auth.jwt() ->> 'email')
);
drop policy if exists "chat v6 delete own" on public.chat;
create policy "chat v6 delete own" on public.chat for delete to authenticated
using (public.is_member() and author_email = lower(auth.jwt() ->> 'email'));

drop policy if exists "msg read" on public.messages;
create policy "msg read" on public.messages for select to authenticated using (
  public.is_member() and public.in_conversation(conversation_id)
  and not exists (select from public.message_hides h where
    h.email = lower(auth.jwt() ->> 'email') and h.scope = messages.conversation_id::text and h.message_id = messages.id)
);
drop policy if exists "msg add" on public.messages;
create policy "msg add" on public.messages for insert to authenticated with check (
  public.is_member() and public.in_conversation(conversation_id) and author_email = lower(auth.jwt() ->> 'email')
);
drop policy if exists "msg del own" on public.messages;
create policy "msg del own" on public.messages for delete to authenticated using (
  public.is_member() and public.in_conversation(conversation_id) and author_email = lower(auth.jwt() ->> 'email')
);

create index if not exists chat_v6_attachments_gin on public.chat using gin (attachments jsonb_path_ops);
create index if not exists messages_v6_attachments_gin on public.messages using gin (attachments jsonb_path_ops);

drop policy if exists "chat v6 storage insert" on storage.objects;
create policy "chat v6 storage insert" on storage.objects for insert to authenticated with check (
 bucket_id = 'chat-files' and public.is_member()
 and (storage.foldername(name))[1] = lower(auth.jwt() ->> 'email')
 and array_length(storage.foldername(name), 1) = 2
 and split_part(name, '/', 3) ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
 and case when (storage.foldername(name))[2] = 'all' then true
          when (storage.foldername(name))[2] ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
          then public.in_conversation(((storage.foldername(name))[2])::uuid) else false end
);
drop policy if exists "chat v6 storage read" on storage.objects;
create policy "chat v6 storage read" on storage.objects for select to authenticated using (
 bucket_id = 'chat-files' and public.is_member() and
 case when (storage.foldername(name))[2] = 'all' then
  exists (select from public.chat c where c.attachments @> jsonb_build_array(jsonb_build_object('path', storage.objects.name)))
 else
  exists (select from public.messages m where m.conversation_id::text = (storage.foldername(storage.objects.name))[2]
          and m.attachments @> jsonb_build_array(jsonb_build_object('path', storage.objects.name)))
 end
);

-- No direct storage DELETE: Supabase requires SELECT for DELETE, while files
-- without a visible message must not become readable again even to the sender.
-- A trusted admin can garbage-collect unreferenced objects via the Storage API.

do $$ begin alter publication supabase_realtime add table public.message_hides;
exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.members;
exception when duplicate_object then null; end $$;

commit;

-- ============================================================================
-- 18. ФОТОАЛЬБОМ: владелец удаляет файл, затем его карточку.
-- ============================================================================
begin;

-- Keep gallery files distinct from receipts in the same private bucket.
create index if not exists photos_by_path on public.photos(path);
revoke update on public.photos from public, anon, authenticated;
grant select, insert, delete on public.photos to authenticated;

drop policy if exists "photos add" on public.photos;
create policy "photos add" on public.photos for insert to authenticated with check (
  public.is_member()
  and lower(by) = lower(auth.jwt() ->> 'email')
  and path <> '' and position('/' in path) = 0
  and exists (
    select from storage.objects o
    where o.bucket_id = 'photos' and o.name = photos.path and o.owner_id = auth.uid()::text
  )
);

drop policy if exists "album delete own file" on storage.objects;
create policy "album delete own file" on storage.objects for delete to authenticated using (
  bucket_id = 'photos' and public.is_member()
  and owner_id = auth.uid()::text
  and name <> '' and position('/' in name) = 0
  and exists (
    select from public.photos p
    where p.path = storage.objects.name and lower(p.by) = lower(auth.jwt() ->> 'email')
  )
);

-- A client cannot accidentally discard the only link before the file has
-- been removed. SELECT rights remain unchanged for existing gallery files.
drop policy if exists "photos delete own missing object" on public.photos;
create policy "photos delete own missing object" on public.photos for delete to authenticated using (
  public.is_member() and lower(by) = lower(auth.jwt() ->> 'email')
  and not exists (select from storage.objects o where o.bucket_id = 'photos' and o.name = photos.path)
);

commit;

-- ============================================================================
-- 19. ЧАТ: любое новое удаление допускается только для своих сообщений.
-- ============================================================================
begin;

-- Keep pre-existing hides intact. Never infer ownership of legacy chat rows.
drop policy if exists "chat v6 hide visible" on public.message_hides;
create policy "chat v6 hide visible" on public.message_hides for insert to authenticated
with check (
  email = lower(auth.jwt() ->> 'email') and public.is_member() and
  (case when scope = 'all' then
     exists (select from public.chat c where c.id = message_id and c.author_email = lower(auth.jwt() ->> 'email'))
   else
     exists (select from public.messages m where m.id = message_id and m.conversation_id::text = scope
              and m.author_email = lower(auth.jwt() ->> 'email'))
   end)
);

commit;

-- 20. Права участников, авторство записей и доступ к фотографиям.
-- Применяется после разделов 1–19. Новые проверки не меняют старые сообщения.
begin;

-- Эти функции участвуют в RLS. У бывшего участника может остаться запись
-- в составе беседы, но она не должна подтверждать членство через RPC.
alter function public.is_member() set search_path = '';
create or replace function public.in_conversation(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_member() and exists (
    select from public.conversation_members c
    where c.conversation_id=cid and lower(c.email)=lower(auth.jwt()->>'email')
  )
$$;
revoke execute on function public.is_member(), public.in_conversation(uuid)
  from public, anon;
grant execute on function public.is_member(), public.in_conversation(uuid)
  to authenticated;

-- Не полагаться на исходные привилегии проекта. Состав и создание беседы
-- обслуживает create_conversation, удаление отдельного сообщения проверяет RLS.
revoke all on public.members, public.conversations, public.conversation_members,
  public.chat, public.messages, public.message_reactions, public.events,
  public.help, public.help_resp, public.photos from public, anon, authenticated;
grant select on public.members, public.conversations, public.conversation_members
  to authenticated;
grant update (birthday, nickname) on public.members to authenticated;
grant select, delete on public.chat, public.messages, public.message_reactions,
  public.events, public.help, public.help_resp, public.photos to authenticated;
grant insert (name, author_email, text, attachments) on public.chat to authenticated;
grant insert (conversation_id, author_email, author_name, text, attachments)
  on public.messages to authenticated;
grant insert (message_id, email, emoji) on public.message_reactions to authenticated;
grant insert (title, date, place, by) on public.events to authenticated;
grant insert (title, text, urgent, by) on public.help to authenticated;
grant insert (help_id, email) on public.help_resp to authenticated;
grant insert (path, by) on public.photos to authenticated;
revoke insert on public.challenges, public.receipts, public.fund from authenticated;
grant insert (title, text, until, by) on public.challenges to authenticated;
grant insert (amount, note, path, by, from_fund) on public.receipts to authenticated;
grant insert (amount, note, by) on public.fund to authenticated;

-- Реестр подписок нужен клиенту только для сверки адреса текущего устройства.
do $$ begin
  if to_regclass('public.push_devices') is not null then
    revoke all on public.push_devices from public, anon, authenticated;
    grant select (endpoint), insert (endpoint, p256dh, auth_key), delete
      on public.push_devices to authenticated;
  end if;
end $$;

drop policy if exists "events add" on public.events;
create policy "events add" on public.events for insert to authenticated with check (
  (select public.is_member()) and by = (select lower(auth.jwt()->>'email'))
  and title ~ '[^[:space:]]' and char_length(title) <= 120 and isfinite(date)
  and char_length(coalesce(place,'')) <= 160
);
drop policy if exists "events del own" on public.events;
create policy "events del own" on public.events for delete to authenticated using (
  (select public.is_member()) and lower(by) = (select lower(auth.jwt()->>'email'))
);
drop policy if exists "help add" on public.help;
create policy "help add" on public.help for insert to authenticated with check (
  (select public.is_member()) and by = (select lower(auth.jwt()->>'email'))
  and title ~ '[^[:space:]]' and char_length(title) <= 120
  and char_length(coalesce(text,'')) <= 500
);
drop policy if exists "help del own" on public.help;
create policy "help del own" on public.help for delete to authenticated using (
  (select public.is_member()) and lower(by) = (select lower(auth.jwt()->>'email'))
);
drop policy if exists "resp add own" on public.help_resp;
create policy "resp add own" on public.help_resp for insert to authenticated with check (
  (select public.is_member()) and email = (select lower(auth.jwt()->>'email'))
);
drop policy if exists "resp del own" on public.help_resp;
create policy "resp del own" on public.help_resp for delete to authenticated using (
  (select public.is_member()) and lower(email) = (select lower(auth.jwt()->>'email'))
);
drop policy if exists challenge_body on public.challenges;
create policy challenge_body on public.challenges as restrictive for insert to authenticated
with check (title ~ '[^[:space:]]' and char_length(title) <= 140
  and char_length(coalesce(text,'')) <= 2000 and (until is null or isfinite(until)));
drop policy if exists fund_note on public.fund;
create policy fund_note on public.fund as restrictive for insert to authenticated
with check (char_length(coalesce(note,'')) <= 500);
drop policy if exists receipt_note on public.receipts;
create policy receipt_note on public.receipts as restrictive for insert to authenticated
with check (char_length(coalesce(note,'')) <= 500);

-- Проверки авторства, видимости и вложений из разделов 17–19 сохраняются.
-- Имя для истории берётся из профиля на момент отправки.
create or replace function club_internal.chat_sender() returns trigger
language plpgsql security invoker set search_path='' as $$
declare
  sender_name text;
begin
  if new.author_email is null then return new; end if;
  select coalesce(nullif(m.nickname,''), nullif(m.name,''), 'Друг клуба')
  into sender_name from public.members m
  where lower(m.email) = lower(auth.jwt()->>'email') order by m.email limit 1;
  if found then
    if tg_table_name = 'chat' then new.name := sender_name;
    else new.author_name := sender_name; end if;
  end if;
  return new;
end $$;
revoke all on function club_internal.chat_sender() from public, anon, authenticated;
create or replace trigger chat_sender before insert on public.chat
  for each row execute function club_internal.chat_sender();
create or replace trigger chat_sender before insert on public.messages
  for each row execute function club_internal.chat_sender();

do $$ declare t text; begin
  foreach t in array array['chat','messages'] loop
    execute format('drop policy if exists message_body on public.%I',t);
    execute format($policy$
      create policy message_body on public.%I as restrictive for insert to authenticated
      with check (char_length(text) <= 500 and (text ~ '[^[:space:]]' or jsonb_array_length(attachments)>0))
    $policy$,t);
  end loop;
end $$;
drop policy if exists "rx add" on public.message_reactions;
create policy "rx add" on public.message_reactions for insert to authenticated with check (
  (select public.is_member()) and email = (select lower(auth.jwt()->>'email'))
  and emoji in ('❤️','😂','🔥','👍','😮')
  and exists (select from public.messages m where m.id = message_id)
);
drop policy if exists "rx del own" on public.message_reactions;
create policy "rx del own" on public.message_reactions for delete to authenticated using (
  (select public.is_member()) and lower(email) = (select lower(auth.jwt()->>'email'))
  and exists (select from public.messages m where m.id = message_id)
);

-- Единый приватный бакет галереи и чеков. Не расширяем старые лимиты.
update storage.buckets set public=false, file_size_limit=least(file_size_limit,26214400)
where id='photos';
do $$ begin
  if exists (select from information_schema.columns where table_schema='storage'
             and table_name='buckets' and column_name='allowed_mime_types') then
    update storage.buckets b
    set allowed_mime_types = array(
      select mime from unnest(array['image/jpeg','image/png','image/webp','image/gif',
                                    'image/avif','image/heic','image/heif','image/bmp']) mime
      where b.allowed_mime_types is null or 'image/*'=any(b.allowed_mime_types)
        or '*/*'=any(b.allowed_mime_types) or mime=any(b.allowed_mime_types)
    ) where id='photos';
  end if;
end $$;
create index if not exists receipt_photo_path on public.receipts(path) where path is not null;
-- Не подменять отсутствующий файл старой карточки повторной загрузкой по тому же пути.
drop policy if exists "bucket photos write" on storage.objects;
create policy "bucket photos write" on storage.objects for insert to authenticated
with check (
  bucket_id='photos' and (select public.is_member())
  and (name ~ '^[^/]+$' or name ~ '^receipts/[a-zA-Z0-9_-]+[.][a-zA-Z0-9]+$')
  and not exists (select from public.photos p where p.path=storage.objects.name)
  and not exists (select from public.receipts r where r.path=storage.objects.name)
);
-- До успешной привязки и после удаления записи объект виден только владельцу.
drop policy if exists "bucket photos read" on storage.objects;
create policy "bucket photos read" on storage.objects for select to authenticated using (
  bucket_id='photos' and (select public.is_member()) and (
    owner_id = (select auth.uid()::text)
    or exists (select from public.photos p where p.path=storage.objects.name)
    or exists (select from public.receipts r where r.path=storage.objects.name)
  )
);
-- Удаление фотоальбома сохраняет порядок из раздела 18. Чеки удаляются
-- в обратном порядке. После удаления чека или неудавшейся публикации
-- автор может очистить собственный файл через Storage API.
drop policy if exists "remove own unlinked photo" on storage.objects;
create policy "remove own unlinked photo" on storage.objects for delete to authenticated using (
  bucket_id='photos' and (select public.is_member()) and owner_id=(select auth.uid()::text)
  and (name ~ '^[^/]+$' or name ~ '^receipts/[a-zA-Z0-9_-]+[.][a-zA-Z0-9]+$')
  and metadata->>'size' ~ '^[0-9]{1,9}$'
  and not exists (select from public.photos p where p.path=storage.objects.name)
  and not exists (select from public.receipts r where r.path=storage.objects.name)
);
-- Новые чеки с фотографией ссылаются только на свою загрузку до 10 МиБ.
drop policy if exists receipt_photo_owner on public.receipts;
create policy receipt_photo_owner on public.receipts as restrictive for insert to authenticated
with check (path is null or (
  path ~ '^receipts/[a-zA-Z0-9_-]+[.][a-zA-Z0-9]+$'
  and exists (
    select from storage.objects o where o.bucket_id='photos' and o.name=receipts.path
      and o.owner_id=(select auth.uid()::text)
      and case when o.metadata->>'size' ~ '^[0-9]{1,9}$'
               then (o.metadata->>'size')::integer between 1 and 10485760 else false end
  )
));
create index if not exists messages_timeline on public.messages(conversation_id,ts desc,id desc);
create index if not exists chat_timeline on public.chat(ts desc,id desc);
create index if not exists photos_timeline on public.photos(ts desc,id desc);
create index if not exists events_calendar on public.events(date,id);
commit;

-- 21. Ответы, закрепления, прочтение и личный центр уведомлений
begin;
alter table public.chat add column if not exists reply_id bigint references public.chat(id) on delete set null;
alter table public.messages add column if not exists reply_id bigint references public.messages(id) on delete set null;
grant insert (reply_id) on public.chat, public.messages to authenticated;
create index if not exists chat_reply on public.chat(reply_id) where reply_id is not null;
create index if not exists dm_reply on public.messages(reply_id) where reply_id is not null;

-- Invoker visibility includes personal hides. Replies never copy content.
create or replace function club_internal.check_reply() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if new.reply_id is null then return new; end if;
 if tg_table_name='chat' then
   perform 1 from public.chat where id=new.reply_id;
 else
   perform 1 from public.messages where id=new.reply_id and conversation_id=new.conversation_id;
 end if;
 if not found then raise exception 'Unavailable reply' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function club_internal.check_reply() from public,anon,authenticated;
create or replace trigger check_reply before insert on public.chat for each row execute function club_internal.check_reply();
create or replace trigger check_reply before insert on public.messages for each row execute function club_internal.check_reply();

create table if not exists public.message_marks(
 id bigint generated always as identity primary key,
 scope text not null, target bigint not null, kind text not null check(kind in ('seen','pin')),
 actor text not null default lower(auth.jwt()->>'email'),
 created_at timestamptz not null default now(),
 unique(scope,target,kind,actor)
);
create unique index if not exists one_pin on public.message_marks(scope,target) where kind='pin';
create index if not exists marks_recent on public.message_marks(scope,kind,id desc);
alter table public.message_marks enable row level security;
revoke all on public.message_marks from public,anon,authenticated;
grant select,delete,insert(scope,target,kind) on public.message_marks to authenticated;

create table if not exists public.club_inbox(
 id bigint generated always as identity primary key,
 recipient text not null, actor text not null, kind text not null,
 scope text not null, target bigint not null, seen boolean not null default false,
 created_at timestamptz not null default now()
);
create index if not exists inbox_recent on public.club_inbox(recipient,id desc);
create index if not exists inbox_source on public.club_inbox(scope,target);
alter table public.club_inbox enable row level security;
revoke all on public.club_inbox from public,anon,authenticated;
grant select,update(seen) on public.club_inbox to authenticated;
-- Restrict metadata to the same audience as each visible message.
drop policy if exists marks_access on public.message_marks;
create policy marks_access on public.message_marks for all to authenticated
using ((select public.is_member()) and (
 (scope='all' and exists(select from public.chat c where c.id=target)) or
 exists(select from public.messages m where m.id=target and m.conversation_id::text=scope)
)) with check (actor=(select lower(auth.jwt()->>'email')) and (select public.is_member()) and (
 (scope='all' and exists(select from public.chat c where c.id=target and (kind='pin' or lower(c.author_email)<>actor))) or
 exists(select from public.messages m where m.id=target and m.conversation_id::text=scope and (kind='pin' or lower(m.author_email)<>actor))
));
drop policy if exists remove_pin on public.message_marks;
create policy remove_pin on public.message_marks as restrictive for delete to authenticated
using(kind='pin' and actor=(select lower(auth.jwt()->>'email')));
drop policy if exists inbox_owner on public.club_inbox;
create policy inbox_owner on public.club_inbox for all to authenticated
using (recipient=(select lower(auth.jwt()->>'email')) and (select public.is_member()) and (
 scope in ('events','help','photos','challenges','fund','receipts')
 or (scope='all' and exists(select from public.chat c where c.id=target))
 or exists(select from public.messages m where m.id=target and m.conversation_id::text=scope)
));

-- Fan out references only. The client cannot choose a recipient or forge an alert.
create or replace function club_internal.record_activity() returns trigger
language plpgsql security definer set search_path='' as $$
declare
 source jsonb; room text:=tg_table_name; item bigint; sender text;
 action text:=tg_table_name; personal text; parent bigint; parent_author text;
begin
 if tg_op='DELETE' then source=to_jsonb(old); else source=to_jsonb(new); end if;
 sender=lower(coalesce(source->>'author_email',source->>'actor',source->>'by',source->>'email',auth.jwt()->>'email'));
 if room='message_marks' then
   room=source->>'scope'; item=(source->>'target')::bigint; action=source->>'kind';
   if action='seen' then
     if tg_op='DELETE' then return null; end if;
     update public.club_inbox set seen=true where recipient=sender and scope=room and target=item and not seen;
     return null;
   end if;
 elsif room='message_reactions' then
   item=(source->>'message_id')::bigint;
   select conversation_id::text,lower(author_email) into room,personal from public.messages where id=item;
   if personal is null then return null; end if;
   action='reaction';
 elsif room='help_resp' then
   room='help';item=(source->>'help_id')::bigint;
   select lower(by) into personal from public.help where id=item;
   if personal is null then return null; end if;
   action='response';
 else
   item=(source->>'id')::bigint;
   if room in ('chat','messages') then
     action='message';room=coalesce(source->>'conversation_id','all');
     parent=(source->>'reply_id')::bigint;
     if parent is not null then
       if room='all' then select lower(author_email) into parent_author from public.chat where id=parent;
       else select lower(author_email) into parent_author from public.messages where id=parent; end if;
     end if;
   end if;
 end if;
 if tg_op='DELETE' then
   if action in ('pin','reaction','response') then
     if action='reaction' and exists(select from public.message_reactions where message_id=item and lower(email)=sender) then return null; end if;
     delete from public.club_inbox where scope=room and target=item and kind=action and actor=sender;
   else
     delete from public.club_inbox where scope=room and target=item;
     if action='message' then delete from public.message_marks where scope=room and target=item; end if;
   end if;
   return null;
 end if;
 if sender is null then return null; end if;
 if action='reaction' and exists(select from public.club_inbox where scope=room and target=item and kind=action and actor=sender) then return null; end if;
 insert into public.club_inbox(recipient,actor,kind,scope,target)
 select distinct lower(u.email),sender,case when lower(u.email)=parent_author then 'reply' else action end,room,item
 from public.members u where lower(u.email)<>sender
 and (personal is null or lower(u.email)=personal)
 and (action not in ('message','pin','reaction') or room='all' or exists(
   select from public.conversation_members cm where cm.conversation_id::text=room and lower(cm.email)=lower(u.email)
 ));
 return null;
end $$;
revoke all on function club_internal.record_activity() from public,anon,authenticated;
do $$ declare t text; begin
 foreach t in array array['chat','messages','message_marks','message_reactions','events','help','help_resp','photos','challenges','fund','receipts'] loop
  execute format('create or replace trigger record_activity after insert or delete on public.%I for each row execute function club_internal.record_activity()',t);
 end loop;
 foreach t in array array['message_marks','club_inbox'] loop
  if not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
   execute format('alter publication supabase_realtime add table public.%I',t);
  end if;
 end loop;
end $$;
commit;
