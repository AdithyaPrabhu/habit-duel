-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run

create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  household text not null,
  member text not null,
  name text not null,
  points int not null default 1,
  sort int not null default 0,
  created_at timestamptz default now()
);

create table if not exists checkins (
  id uuid primary key default gen_random_uuid(),
  household text not null,
  member text not null,
  goal_id uuid not null references goals(id) on delete cascade,
  day date not null,
  created_at timestamptz default now(),
  unique (goal_id, day)
);

create index if not exists goals_household_idx on goals (household);
create index if not exists checkins_household_day_idx on checkins (household, day);

-- No login: access is controlled by the household code. Anyone with the anon key
-- can read/write, so keep the code long and random.
alter table goals enable row level security;
alter table checkins enable row level security;
create policy "open goals" on goals for all to anon using (true) with check (true);
create policy "open checkins" on checkins for all to anon using (true) with check (true);

-- Enable live updates
alter publication supabase_realtime add table goals;
alter publication supabase_realtime add table checkins;
