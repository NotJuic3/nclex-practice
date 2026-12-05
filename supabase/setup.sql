-- NCLEX Practice: anonymous answer log.
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste all of this > Run.
-- Safe to run again: it only creates things that are missing.
--
-- What the website can do with the public (publishable) key:
--   * add one answer row at a time (it can never read, change or delete rows)
--   * delete every row for its OWN device id ("Delete my answer data" in the app)
--   * call ping() so the free project doesn't pause from inactivity
-- Everything else, including reading the data, needs you signed in to the dashboard.

create table if not exists public.answers (
  id            bigint generated always as identity primary key,
  created_at    timestamptz not null default now(),
  device_id     uuid        not null,                -- random id made by the browser; not linked to a person
  question_id   text        not null check (question_id ~ '^b\w{1,12}-q\d{1,4}$'),
  q_rev         text        not null check (char_length(q_rev) between 1 and 16), -- fingerprint of the question text, so edits can be told apart
  first_attempt boolean     not null,                -- true if this device had never answered this question before
  picked        text[]      not null check (cardinality(picked) between 1 and 6),
  correct       boolean     not null,
  time_ms       integer     check (time_ms between 0 and 3600000),  -- null if unknown
  confidence    text        check (confidence in ('sure','guess')),  -- null if the player skipped the tap
  mode          text        not null check (mode in ('practice','retry','mock','challenge')),
  app_version   text        check (char_length(app_version) <= 20)
);
create index if not exists answers_question_idx on public.answers (question_id);
create index if not exists answers_device_idx   on public.answers (device_id);

alter table public.answers enable row level security;

-- Website (anon role) may insert only. No select/update/delete policies = no reading or editing.
drop policy if exists "website can add answers" on public.answers;
create policy "website can add answers" on public.answers
  for insert to anon with check (true);

revoke all on public.answers from anon, authenticated;
grant insert on public.answers to anon;

-- Lets a device erase its own rows. Only someone holding that device's random id can do it.
create or replace function public.delete_my_answers(p_device uuid)
returns integer language sql security definer set search_path = public as $$
  with gone as (delete from public.answers where device_id = p_device returning 1)
  select count(*)::int from gone;
$$;
revoke all on function public.delete_my_answers(uuid) from public;
grant execute on function public.delete_my_answers(uuid) to anon;

-- Keep-alive for the free plan. Returns 1 and touches the database.
create or replace function public.ping()
returns integer language sql stable as $$ select 1 $$;
revoke all on function public.ping() from public;
grant execute on function public.ping() to anon;
