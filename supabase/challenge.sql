-- NCLEX Practice: weekly class challenge.
-- Run this once in the Supabase dashboard (SQL Editor > New query > paste all of this > Run),
-- AFTER setup.sql. Safe to run again: it only creates or replaces things, it never deletes scores.
--
-- Class codes are NOT in this file, because this repo is public. Add them yourself in the SQL Editor:
--     insert into public.ch_classes (code, name) values ('YOUR-CODE', 'Class name');
-- See supabase/README.md, "Weekly class challenge".
--
-- How it fits together
--   * Players have no accounts. Joining with a class code and a nickname makes a player and returns a
--     recovery code like "maple-tiger-4821". The app keeps that code in the browser and sends it with
--     every request; the database stores only a hash of it. Typing it on a new phone restores the player.
--   * The website can't touch any table directly. It can only call the challenge_* functions below,
--     which check the recovery code, grade answers against the answer key HERE (so scores can't be faked
--     from the browser), and allow one answer per question per player per week.
--   * The answer key and the weekly question lists are copied in from questions.json and weeks.json by
--     the "Sync challenge" GitHub Action (challenge_sync, which needs the secret key).
--   * Weeks run Monday 12:00 AM to Sunday 11:59 PM, Eastern time.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.ch_classes (
  id         int generated always as identity primary key,
  code       text not null unique check (code ~ '^[A-Za-z0-9-]{4,20}$'),
  name       text not null check (char_length(name) between 1 and 60),
  created_at timestamptz not null default now()
);
create unique index if not exists ch_classes_code_ci on public.ch_classes (upper(code));

create table if not exists public.ch_players (
  id         uuid primary key default gen_random_uuid(),
  class_id   int  not null references public.ch_classes (id) on delete cascade,
  nickname   text not null check (nickname ~ '^[A-Za-z0-9][A-Za-z0-9 _.-]{1,19}$'),
  code_hash  bytea not null unique,           -- sha256 of the recovery code; the code itself is never stored
  created_at timestamptz not null default now(),
  last_seen  timestamptz not null default now()
);
create unique index if not exists ch_players_nick on public.ch_players (class_id, lower(nickname));

-- Answer key, copied from questions.json (live questions only).
create table if not exists public.ch_key (
  question_id text primary key,
  qtype       text not null check (qtype in ('mc','sata')),
  answer      text[] not null,
  difficulty  text not null check (difficulty in ('easy','medium','hard')),
  synced_at   timestamptz not null default now()
);

-- The 20 questions for each week, copied from weeks.json.
create table if not exists public.ch_weeks (
  week_start date primary key check (extract(isodow from week_start) = 1),  -- always a Monday
  season     text not null,                    -- e.g. 'preseason', 'spring-2027'; the season board adds up one season
  label      text not null,
  ids        text[] not null
);

create table if not exists public.ch_answers (
  player_id   uuid not null references public.ch_players (id) on delete cascade,
  week_start  date not null references public.ch_weeks (week_start) on delete cascade,
  question_id text not null,
  picked      text[] not null,
  earned      int not null,
  possible    int not null,
  points      numeric(6,3) not null,           -- share earned x difficulty weight (easy 1, medium 2, hard 3)
  full_credit boolean not null,
  time_ms     int,
  created_at  timestamptz not null default now(),
  primary key (player_id, week_start, question_id)   -- first attempt only: a second answer is ignored
);

create table if not exists public.ch_bonus (
  player_id  uuid not null references public.ch_players (id) on delete cascade,
  week_start date not null references public.ch_weeks (week_start) on delete cascade,
  kind       text not null check (kind in ('mock')),
  points     numeric(6,3) not null,
  created_at timestamptz not null default now(),
  primary key (player_id, week_start, kind)          -- at most one mock bonus per week
);

-- No direct access from the website to any of these tables.
alter table public.ch_classes enable row level security;
alter table public.ch_players enable row level security;
alter table public.ch_key     enable row level security;
alter table public.ch_weeks   enable row level security;
alter table public.ch_answers enable row level security;
alter table public.ch_bonus   enable row level security;
revoke all on public.ch_classes, public.ch_players, public.ch_key, public.ch_weeks, public.ch_answers, public.ch_bonus
  from anon, authenticated;

-- ---------- helpers (not callable by the website) ----------

create or replace function public.ch_this_week() returns date
language sql stable set search_path = public as $$
  select date_trunc('week', now() at time zone 'America/New_York')::date
$$;

create or replace function public.ch_hash(p_code text) returns bytea
language sql immutable set search_path = public, extensions as $$
  select extensions.digest(regexp_replace(lower(trim(coalesce(p_code, ''))), '[\s_]+', '-', 'g'), 'sha256')
$$;

-- Finds the player for a recovery code and marks them as seen. Null if the code is wrong.
create or replace function public.ch_player(p_code text) returns public.ch_players
language sql volatile set search_path = public as $$
  update public.ch_players set last_seen = now() where code_hash = public.ch_hash(p_code) returning *
$$;

-- Same rule as scoring.js: mc 0/1; sata +1 per right pick, -1 per wrong pick, never below 0.
create or replace function public.ch_score(p_type text, p_answer text[], p_picked text[],
  out earned int, out possible int, out full_credit boolean)
language plpgsql immutable set search_path = public as $$
declare hits int; misses int; pick text[];
begin
  select coalesce(array_agg(distinct x), '{}') into pick from unnest(p_picked) x;
  hits   := (select count(*) from unnest(pick) x where x = any(p_answer));
  misses := cardinality(pick) - hits;
  full_credit := hits = cardinality(p_answer) and misses = 0;
  if p_type = 'sata' then possible := cardinality(p_answer); earned := greatest(0, hits - misses);
  else possible := 1; earned := case when full_credit then 1 else 0 end; end if;
end $$;

create or replace function public.ch_weight(p_difficulty text) returns int
language sql immutable as $$ select case p_difficulty when 'easy' then 1 when 'hard' then 3 else 2 end $$;

-- Recovery codes: two words and four digits, e.g. "maple-tiger-4821".
create or replace function public.ch_new_code() returns text
language plpgsql volatile set search_path = public, extensions as $$
declare
  w text[] := array['acorn','amber','anchor','apple','arrow','aspen','atlas','badge','bagel','basil','beach','beacon',
    'berry','birch','bison','blaze','bloom','blue','bolt','brave','breeze','brook','cabin','cactus','camel','candle',
    'canoe','canyon','cedar','chalk','cherry','chess','cider','cliff','clover','cobalt','comet','coral','cosmo','cotton',
    'crane','creek','crisp','crown','daisy','delta','denim','dune','eagle','echo','ember','falcon','fern','fiddle',
    'fig','flint','float','forest','fox','frost','galaxy','garnet','gecko','ginger','glade','globe','goose','grape',
    'gravel','grove','harbor','hazel','heron','hickory','honey','husky','igloo','indigo','iris','island','ivory','ivy',
    'jade','jasper','jelly','juniper','kayak','kettle','kite','koala','lagoon','lantern','lark','lemon','lily','lime',
    'linen','lotus','lunar','lynx','mango','maple','marble','meadow','melon','mint','misty','mocha','moose','moss',
    'nectar','nimbus','noble','nova','nutmeg','oak','oasis','ocean','olive','onyx','opal','orbit','orchid','otter',
    'owl','panda','paper','peach','pearl','pebble','pepper','pine','pixel','planet','plum','polar','poppy','prairie',
    'quartz','quill','rain','raven','reef','ridge','river','robin','rocket','rose','ruby','saddle','sage','salmon',
    'sand','sierra','silver','slate','sparrow','spruce','star','stone','storm','sugar','summit','sun','swan','tango',
    'teal','thistle','thunder','tiger','timber','topaz','trail','tulip','tundra','turtle','velvet','violet','walnut',
    'wave','willow','wind','wolf','wren','yarrow','zebra','zephyr','zinnia'];
  b bytea; n int := cardinality(w);
begin
  b := extensions.gen_random_bytes(6);
  return w[1 + ((get_byte(b,0) * 256 + get_byte(b,1)) % n)] || '-' ||
         w[1 + ((get_byte(b,2) * 256 + get_byte(b,3)) % n)] || '-' ||
         lpad(((get_byte(b,4) * 256 + get_byte(b,5)) % 10000)::text, 4, '0');
end $$;

-- ---------- what the website can call ----------

-- Join a class. Returns the recovery code (shown to the player once) or {"error": ...}.
create or replace function public.challenge_join(p_class text, p_nick text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare c public.ch_classes; nick text := regexp_replace(trim(coalesce(p_nick, '')), '\s+', ' ', 'g'); new_code text;
begin
  select * into c from public.ch_classes where upper(ch_classes.code) = upper(trim(coalesce(p_class, '')));
  if c.id is null then return jsonb_build_object('error', 'bad_class'); end if;
  if nick !~ '^[A-Za-z0-9][A-Za-z0-9 _.-]{1,19}$' then return jsonb_build_object('error', 'bad_nick'); end if;
  if exists (select 1 from public.ch_players where class_id = c.id and lower(nickname) = lower(nick)) then
    return jsonb_build_object('error', 'nick_taken'); end if;
  for i in 1..5 loop
    new_code := public.ch_new_code();
    begin
      insert into public.ch_players (class_id, nickname, code_hash) values (c.id, nick, public.ch_hash(new_code));
      return jsonb_build_object('code', new_code, 'nickname', nick, 'class', c.name);
    exception when unique_violation then
      if exists (select 1 from public.ch_players where class_id = c.id and lower(nickname) = lower(nick)) then
        return jsonb_build_object('error', 'nick_taken'); end if;   -- someone took the name a moment ago
    end;
  end loop;
  return jsonb_build_object('error', 'try_again');
end $$;

-- Who am I? Used to restore a player on a new phone. {"error":"bad_code"} if the code is wrong.
create or replace function public.challenge_me(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare p public.ch_players; cname text;
begin
  p := public.ch_player(p_code);
  if p.id is null then perform pg_sleep(0.5); return jsonb_build_object('error', 'bad_code'); end if;  -- slows guessing
  select name into cname from public.ch_classes where id = p.class_id;
  return jsonb_build_object('nickname', p.nickname, 'class', cname);
end $$;

-- This week's questions and the player's answers so far.
create or replace function public.challenge_week(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare p public.ch_players; w public.ch_weeks;
begin
  p := public.ch_player(p_code);
  if p.id is null then perform pg_sleep(0.5); return jsonb_build_object('error', 'bad_code'); end if;
  select * into w from public.ch_weeks where week_start = public.ch_this_week();
  if w.week_start is null then
    return jsonb_build_object('none', true, 'next', (select min(week_start) from public.ch_weeks where week_start > public.ch_this_week()));
  end if;
  return jsonb_build_object(
    'week_start', w.week_start, 'label', w.label, 'season', w.season,
    'ids', (select coalesce(jsonb_agg(i order by o), '[]') from unnest(w.ids) with ordinality t(i, o)
            where exists (select 1 from public.ch_key k where k.question_id = i)),
    'answers', (select coalesce(jsonb_agg(jsonb_build_object('id', question_id, 'picked', picked, 'points', points)), '[]')
                from public.ch_answers where player_id = p.id and week_start = w.week_start),
    'bonus', (select coalesce(sum(points), 0) from public.ch_bonus where player_id = p.id and week_start = w.week_start));
end $$;

-- Submit one answer. Graded here. A second answer to the same question this week is ignored and the
-- first one is returned, so only the first attempt counts.
create or replace function public.challenge_answer(p_code text, p_qid text, p_picked text[], p_time_ms int default null)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare p public.ch_players; w public.ch_weeks; k public.ch_key; s record; a public.ch_answers;
begin
  p := public.ch_player(p_code);
  if p.id is null then perform pg_sleep(0.5); return jsonb_build_object('error', 'bad_code'); end if;
  select * into w from public.ch_weeks where week_start = public.ch_this_week();
  if w.week_start is null or not (p_qid = any(w.ids)) then return jsonb_build_object('error', 'not_this_week'); end if;
  select * into k from public.ch_key where question_id = p_qid;
  if k.question_id is null then return jsonb_build_object('error', 'not_this_week'); end if;
  if p_picked is null or cardinality(p_picked) not between 1 and 6 then return jsonb_build_object('error', 'bad_pick'); end if;
  s := public.ch_score(k.qtype, k.answer, p_picked);
  insert into public.ch_answers (player_id, week_start, question_id, picked, earned, possible, points, full_credit, time_ms)
  values (p.id, w.week_start, p_qid, p_picked, s.earned, s.possible,
          round(s.earned::numeric / s.possible * public.ch_weight(k.difficulty), 3), s.full_credit,
          case when p_time_ms between 0 and 3600000 then p_time_ms end)
  on conflict (player_id, week_start, question_id) do nothing;
  select * into a from public.ch_answers where player_id = p.id and week_start = w.week_start and question_id = p_qid;
  return jsonb_build_object('points', a.points, 'earned', a.earned, 'possible', a.possible, 'full', a.full_credit,
                            'picked', a.picked, 'repeat', a.created_at < now());   -- true if this question was already answered
end $$;

-- Mock bonus: 5 points, once a week, for finishing a mock. Honor system (the mock runs in the browser).
create or replace function public.challenge_mock_bonus(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare p public.ch_players; wk date := public.ch_this_week(); n int;
begin
  p := public.ch_player(p_code);
  if p.id is null then return jsonb_build_object('error', 'bad_code'); end if;
  if not exists (select 1 from public.ch_weeks where week_start = wk) then return jsonb_build_object('added', 0); end if;
  insert into public.ch_bonus (player_id, week_start, kind, points) values (p.id, wk, 'mock', 5) on conflict do nothing;
  get diagnostics n = row_count;
  return jsonb_build_object('added', n * 5);
end $$;

-- The board for the player's class: this week, or the whole season of this week. Shows every player.
create or replace function public.challenge_board(p_code text, p_scope text default 'week') returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare p public.ch_players; wk date := public.ch_this_week(); w public.ch_weeks; weeks date[]; players int;
begin
  p := public.ch_player(p_code);
  if p.id is null then perform pg_sleep(0.5); return jsonb_build_object('error', 'bad_code'); end if;
  select * into w from public.ch_weeks where week_start = wk;
  if w.week_start is null then  -- between weeks: fall back to the most recent week
    select * into w from public.ch_weeks where week_start < wk order by week_start desc limit 1; end if;
  if w.week_start is null then return jsonb_build_object('rows', '[]'::jsonb); end if;
  if p_scope = 'season' then
    select array_agg(week_start) into weeks from public.ch_weeks where season = w.season and week_start <= w.week_start;
  else weeks := array[w.week_start]; end if;
  select count(*) into players from public.ch_players where class_id = p.class_id;
  return jsonb_build_object(
    'scope', case when p_scope = 'season' then 'season' else 'week' end,
    'week_start', w.week_start, 'label', w.label, 'season', w.season,
    'goal', players * cardinality(w.ids),
    'class_answered', (select count(*) from public.ch_answers a join public.ch_players q on q.id = a.player_id
                       where q.class_id = p.class_id and a.week_start = w.week_start),
    'rows', (select coalesce(jsonb_agg(r order by r.rank, lower(r.nickname)), '[]') from (
        select q.nickname, round(t.pts, 1) as points, t.answered, q.id = p.id as me,
               rank() over (order by round(t.pts, 1) desc) as rank
        from public.ch_players q
        cross join lateral (
          select coalesce((select sum(points) from public.ch_answers a where a.player_id = q.id and a.week_start = any(weeks)), 0)
               + coalesce((select sum(points) from public.ch_bonus b where b.player_id = q.id and b.week_start = any(weeks)), 0) as pts,
                 (select count(*) from public.ch_answers a where a.player_id = q.id and a.week_start = any(weeks)) as answered) t
        where q.class_id = p.class_id and (t.answered > 0 or t.pts > 0 or q.id = p.id)) r));
end $$;

-- Leave the class: deletes the player and every score. Returns {"deleted": true}.
create or replace function public.challenge_delete_me(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  delete from public.ch_players where code_hash = public.ch_hash(p_code);
  get diagnostics n = row_count;
  return jsonb_build_object('deleted', n > 0);
end $$;

-- ---------- sync (secret key only; called by the "Sync challenge" GitHub Action) ----------
-- p_key:   [{"id":"b1-q1","type":"mc","answer":["B"],"difficulty":"easy"}, ...]  (live questions)
-- p_weeks: [{"week_start":"2027-01-11","season":"spring-2027","label":"Week 1","ids":[...]}, ...]
-- Questions no longer live are removed from the key, so they can't be answered. Past answers stay.
create or replace function public.challenge_sync(p_key jsonb, p_weeks jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare nk int; nw int;
begin
  delete from public.ch_key where question_id not in (select x->>'id' from jsonb_array_elements(p_key) x);
  insert into public.ch_key (question_id, qtype, answer, difficulty)
  select x->>'id', x->>'type', array(select jsonb_array_elements_text(x->'answer')), x->>'difficulty'
  from jsonb_array_elements(p_key) x
  on conflict (question_id) do update set qtype = excluded.qtype, answer = excluded.answer,
    difficulty = excluded.difficulty, synced_at = now();
  get diagnostics nk = row_count;
  insert into public.ch_weeks (week_start, season, label, ids)
  select (x->>'week_start')::date, x->>'season', x->>'label', array(select jsonb_array_elements_text(x->'ids'))
  from jsonb_array_elements(p_weeks) x
  on conflict (week_start) do update set season = excluded.season, label = excluded.label, ids = excluded.ids;
  get diagnostics nw = row_count;
  return jsonb_build_object('key', nk, 'weeks', nw);
end $$;

-- Who may call what.
revoke all on function public.ch_this_week(), public.ch_hash(text), public.ch_player(text),
  public.ch_score(text, text[], text[]), public.ch_weight(text), public.ch_new_code() from public, anon, authenticated;
revoke all on function public.challenge_join(text, text), public.challenge_me(text), public.challenge_week(text),
  public.challenge_answer(text, text, text[], int), public.challenge_mock_bonus(text), public.challenge_board(text, text),
  public.challenge_delete_me(text), public.challenge_sync(jsonb, jsonb) from public, anon, authenticated;
-- (Supabase grants new functions to anon and authenticated by default, so the revoke above names them.)
grant execute on function public.challenge_join(text, text), public.challenge_me(text), public.challenge_week(text),
  public.challenge_answer(text, text, text[], int), public.challenge_mock_bonus(text), public.challenge_board(text, text),
  public.challenge_delete_me(text) to anon, authenticated;
grant execute on function public.challenge_sync(jsonb, jsonb) to service_role;
