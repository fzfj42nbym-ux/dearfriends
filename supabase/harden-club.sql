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
