-- ============================================================
-- James Against Humanity — Initial Schema
-- Run this in the Supabase SQL editor
-- ============================================================

-- Rooms
create table if not exists public.rooms (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  host_id     uuid,
  status      text not null default 'waiting'
                check (status in ('waiting', 'playing', 'finished')),
  current_round int not null default 0,
  black_deck  jsonb not null default '[]'::jsonb,
  white_deck  jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now()
);

-- Players
create table if not exists public.players (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references public.rooms(id) on delete cascade,
  name        text not null,
  score       int not null default 0,
  hand        jsonb not null default '[]'::jsonb,
  is_czar     boolean not null default false,
  is_ready    boolean not null default false,
  color       text not null default '#ffffff',
  created_at  timestamptz not null default now()
);

-- Rounds
create table if not exists public.rounds (
  id            uuid primary key default gen_random_uuid(),
  room_id       uuid not null references public.rooms(id) on delete cascade,
  round_number  int not null,
  black_card    text not null,
  status        text not null default 'submitting'
                  check (status in ('submitting', 'judging', 'complete')),
  created_at    timestamptz not null default now(),
  unique (room_id, round_number)
);

-- Submissions
create table if not exists public.submissions (
  id              uuid primary key default gen_random_uuid(),
  round_id        uuid not null references public.rounds(id) on delete cascade,
  player_id       uuid not null references public.players(id) on delete cascade,
  white_card      text not null,
  is_winner       boolean not null default false,
  is_james_special boolean not null default false,
  created_at      timestamptz not null default now(),
  unique (round_id, player_id)
);

-- ─── Indexes ──────────────────────────────────────────────────────────────────

create index if not exists idx_rooms_code on public.rooms(code);
create index if not exists idx_players_room_id on public.players(room_id);
create index if not exists idx_rounds_room_id on public.rounds(room_id);
create index if not exists idx_submissions_round_id on public.submissions(round_id);

-- ─── Row Level Security ───────────────────────────────────────────────────────

alter table public.rooms enable row level security;
alter table public.players enable row level security;
alter table public.rounds enable row level security;
alter table public.submissions enable row level security;

-- Rooms: anyone can read/write (game is anonymous)
create policy "rooms_select" on public.rooms for select using (true);
create policy "rooms_insert" on public.rooms for insert with check (true);
create policy "rooms_update" on public.rooms for update using (true);

-- Players: anyone can read all players in a room
create policy "players_select" on public.players for select using (true);
create policy "players_insert" on public.players for insert with check (true);
create policy "players_update" on public.players for update using (true);
create policy "players_delete" on public.players for delete using (true);

-- Rounds: anyone in the game can read
create policy "rounds_select" on public.rounds for select using (true);
create policy "rounds_insert" on public.rounds for insert with check (true);
create policy "rounds_update" on public.rounds for update using (true);

-- Submissions: players can see all submissions (needed for judging)
create policy "submissions_select" on public.submissions for select using (true);
create policy "submissions_insert" on public.submissions for insert with check (true);
create policy "submissions_update" on public.submissions for update using (true);

-- ─── Realtime ─────────────────────────────────────────────────────────────────

-- Enable realtime on all tables
alter publication supabase_realtime add table public.rooms;
alter publication supabase_realtime add table public.players;
alter publication supabase_realtime add table public.rounds;
alter publication supabase_realtime add table public.submissions;

-- ─── Cleanup function (optional, run periodically) ───────────────────────────

-- Delete finished rooms older than 24 hours
create or replace function public.cleanup_old_rooms()
returns void as $$
begin
  delete from public.rooms
  where status = 'finished'
    and created_at < now() - interval '24 hours';
end;
$$ language plpgsql;
