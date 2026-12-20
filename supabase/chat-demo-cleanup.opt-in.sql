-- Запуск вручную администратором, отдельно от schema.sql (после раздела 17).
-- По умолчанию ничего не удаляет. Не подставлять адрес только по имени.
-- Сначала проверить этот отчёт и подтвердить точные адреса с владельцем.
-- Каскадно удалятся личные отметки/оценки, выдачи книг, вишлисты и статус света.
-- Общие деньги, старые сообщения и история остальных жильцов не удаляются.
-- Supabase Auth не удаляется; удаление из members закрывает доступ в клуб.

begin;
with candidates as (
  select email, name, created_at, char from public.members
  where lower(btrim(name)) in ('creator', 'пример') or lower(email) = 'primer@example.com'
)
select m.*,
  (select count(*) from auth.users u where lower(u.email) = lower(m.email)) as auth_accounts,
  (select count(*) from public.conversation_members c where lower(c.email) = lower(m.email)) as conversations_kept,
  (select count(*) from public.messages c where lower(c.author_email) = lower(m.email)) as personal_messages_kept,
  (select count(*) from public.chat c where lower(c.author_email) = lower(m.email)) as identified_shared_messages_kept,
  (select count(*) from public.library_marks c where c.email = m.email) as library_marks_cascade,
  (select count(*) from public.library_loans c where c.borrower_email = m.email) as library_loans_cascade,
  (select count(*) from public.club_wishes c where c.owner = m.email) as wishes_cascade,
  (select count(*) from public.club_lights c where c.owner = m.email) as lights_cascade
from candidates m
order by m.email;

-- После утверждения точных адресов:
-- 1. Вставить их в пустой массив *с учётом регистра*, иначе изменений нет.
-- 2. Запустить блок вместе с ROLLBACK, проверить количество и адреса.
-- 3. Только после проверки заменить ROLLBACK на COMMIT и повторить запуск.
do $$
declare
  approved constant text[] := array[]::text[];
  matched integer;
  removed text[];
begin
  if cardinality(approved) = 0 then return; end if;
  select count(*) into matched
  from public.members m where m.email = any(approved)
    and (lower(btrim(m.name)) in ('creator','пример') or lower(m.email) = 'primer@example.com');
  if matched <> cardinality(approved) then
    raise exception 'Адрес не совпадает с проверенным тестовым участником либо указан дважды';
  end if;
  with deleted as (
    delete from public.members m where m.email = any(approved)
      and (lower(btrim(m.name)) in ('creator','пример') or lower(m.email) = 'primer@example.com')
    returning m.email
  )
  select array_agg(email order by email) into removed from deleted;
  if cardinality(coalesce(removed,array[]::text[])) <> cardinality(approved) then
    raise exception 'Список изменился, удаление отменено';
  end if;
  raise notice 'Тестовые адреса, убранные из списка в этой транзакции: %', removed;
end $$;

rollback;
