-- Sun Devil Summit: database setup.
-- Paste all of this into Supabase → SQL Editor → New query, then click Run. Safe to run once.

-- One row per finished daily climb (this is the leaderboard).
create table if not exists public.plays (
  id          bigint generated always as identity primary key,
  day         int  not null check (day between 1 and 100000),
  name        text check (name is null or char_length(name) between 1 and 20),
  player_id   text not null check (char_length(player_id) between 8 and 64),
  score       int  not null check (score between 0 and 700),
  picks       jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  unique (day, player_id)                       -- one scored climb per player per day
);

-- One row per correct answer. Used to work out how rare each answer is.
create table if not exists public.answers (
  id          bigint generated always as identity primary key,
  day         int  not null check (day between 1 and 100000),
  prompt_id   text not null check (char_length(prompt_id) <= 80),
  answer      text not null check (char_length(answer) <= 120),
  player_id   text not null check (char_length(player_id) between 8 and 64),
  created_at  timestamptz not null default now(),
  unique (day, prompt_id, player_id)            -- each player counts once per prompt per day
);

-- How many times each answer has been given, per prompt (all days combined).
create or replace view public.answer_stats as
  select prompt_id, answer, count(*)::int as n
  from public.answers
  group by prompt_id, answer;

-- Security: players can add rows and read the leaderboard, but never edit or delete anything,
-- and nobody can read other players' ids.
alter table public.plays   enable row level security;
alter table public.answers enable row level security;

drop policy if exists "anyone can read plays" on public.plays;
drop policy if exists "anyone can add a play" on public.plays;
drop policy if exists "anyone can add an answer" on public.answers;
create policy "anyone can read plays"   on public.plays   for select to anon, authenticated using (true);
create policy "anyone can add a play"   on public.plays   for insert to anon, authenticated with check (true);
create policy "anyone can add an answer" on public.answers for insert to anon, authenticated with check (true);

revoke all on public.plays, public.answers from anon, authenticated;
grant select (id, day, name, score, created_at) on public.plays to anon, authenticated;
grant insert (day, name, player_id, score, picks) on public.plays to anon, authenticated;
grant insert (day, prompt_id, answer, player_id) on public.answers to anon, authenticated;
grant select on public.answer_stats to anon, authenticated;

create index if not exists plays_day_score on public.plays (day, score desc);
create index if not exists answers_prompt on public.answers (prompt_id);
