-- MeetMind initial schema. Run in the Supabase SQL editor.
create extension if not exists pgcrypto;

create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  room_name text,
  started_at timestamptz,
  ended_at timestamptz,
  summary text,
  created_at timestamptz not null default now()
);

create table if not exists public.transcript_segments (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  speaker text not null,
  content text not null,
  started_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.action_items (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  title text not null,
  owner text,
  due_date date,
  is_complete boolean not null default false,
  created_at timestamptz not null default now()
);

-- A room name may be reused for multiple meeting sessions.
alter table public.meetings drop constraint if exists meetings_room_name_key;
create index if not exists meetings_user_created_idx on public.meetings(user_id, created_at desc);
create index if not exists transcript_segments_meeting_created_idx on public.transcript_segments(meeting_id, created_at);
create index if not exists action_items_meeting_idx on public.action_items(meeting_id);

alter table public.meetings enable row level security;
alter table public.transcript_segments enable row level security;
alter table public.action_items enable row level security;

create policy "Users manage their meetings" on public.meetings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage their meeting transcripts" on public.transcript_segments
  for all using (exists (select 1 from public.meetings m where m.id = meeting_id and m.user_id = auth.uid()))
  with check (exists (select 1 from public.meetings m where m.id = meeting_id and m.user_id = auth.uid()));
create policy "Users manage their meeting action items" on public.action_items
  for all using (exists (select 1 from public.meetings m where m.id = meeting_id and m.user_id = auth.uid()))
  with check (exists (select 1 from public.meetings m where m.id = meeting_id and m.user_id = auth.uid()));
