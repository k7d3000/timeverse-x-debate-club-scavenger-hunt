-- ============================================================================
-- TIMEVERSE × GUtech Debate Club Scavenger Hunt — Supabase Schema
-- Run this once in your Supabase SQL Editor to enable live multi-device sync!
-- ============================================================================

create table if not exists public.teams (
  id text primary key,
  name text not null,
  member_tag text default '',
  emblem text default 'hourglass',
  started_at bigint not null,
  completed_at bigint,
  completed_stations jsonb not null default '[]'::jsonb,
  hints_used jsonb not null default '{}'::jsonb,
  score integer not null default 0,
  verification_code text not null,
  prize_claimed boolean not null default false,
  updated_at timestamptz default now()
);

create table if not exists public.station_overrides (
  id text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

-- Enable Row Level Security with public event access
alter table public.teams enable row level security;
alter table public.station_overrides enable row level security;

create policy "Public read teams" on public.teams
  for select using (true);

create policy "Public insert/update teams" on public.teams
  for insert with check (true);

create policy "Public update teams" on public.teams
  for update using (true);

create policy "Public delete teams" on public.teams
  for delete using (true);

create policy "Public read station overrides" on public.station_overrides
  for select using (true);

create policy "Public write station overrides" on public.station_overrides
  for all using (true) with check (true);

-- Enable Realtime streaming for the live leaderboard & station editor
alter publication supabase_realtime add table public.teams;
alter publication supabase_realtime add table public.station_overrides;
