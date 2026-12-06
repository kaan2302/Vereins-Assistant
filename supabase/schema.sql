-- Vereins-Assistant – Datenbank-Schema
-- Einmal komplett im Supabase SQL Editor ausführen (Project → SQL Editor → New query → Run).

-- Kann gefahrlos mehrmals ausgeführt werden.

-- ───────────────────────── Tabellen ─────────────────────────

create table if not exists public.teams (
  id          uuid primary key default gen_random_uuid(),
  club_name   text not null,
  team_name   text not null,
  invite_code text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
  created_by  uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now()
);

create table if not exists public.members (
  id           uuid primary key default gen_random_uuid(),
  team_id      uuid not null references public.teams(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         text not null check (role in ('trainer', 'player')),
  display_name text not null,
  position     text,
  created_at   timestamptz not null default now(),
  unique (team_id, user_id)
);

create table if not exists public.videos (
  id              uuid primary key default gen_random_uuid(),
  team_id         uuid not null references public.teams(id) on delete cascade,
  title           text not null,
  category        text not null check (category in ('Aktivierung','Mobilität','Kraft','Speed','Prävention','Regeneration')),
  duration_sec    int,
  material        text not null default 'Ohne Material',
  intensity       text not null default 'Mittel' check (intensity in ('Leicht','Mittel','Hoch')),
  coaching_points text,
  storage_path    text not null,
  created_at      timestamptz not null default now()
);

create table if not exists public.programs (
  id         uuid primary key default gen_random_uuid(),
  team_id    uuid not null references public.teams(id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.program_items (
  id         uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  video_id   uuid not null references public.videos(id) on delete cascade,
  position   int not null default 0,
  reps       text not null default ''
);

create table if not exists public.groups (
  id         uuid primary key default gen_random_uuid(),
  team_id    uuid not null references public.teams(id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id  uuid not null references public.groups(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  primary key (group_id, member_id)
);

create table if not exists public.assignments (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references public.teams(id) on delete cascade,
  program_id  uuid not null references public.programs(id) on delete cascade,
  target      text not null check (target in ('team', 'group', 'players')),
  group_id    uuid references public.groups(id) on delete cascade,
  member_ids  uuid[] not null default '{}',
  weekdays    int[] not null,            -- ISO: 1 = Montag … 7 = Sonntag
  start_date  date not null default current_date,
  end_date    date,
  place       text not null default 'field' check (place in ('field', 'home')),
  remind      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.completions (
  id              uuid primary key default gen_random_uuid(),
  assignment_id   uuid not null references public.assignments(id) on delete cascade,
  member_id       uuid not null references public.members(id) on delete cascade,
  day             date not null,
  program_item_id uuid not null references public.program_items(id) on delete cascade,
  created_at      timestamptz not null default now(),
  unique (assignment_id, member_id, day, program_item_id)
);

create index if not exists members_user_idx on public.members(user_id);
create index if not exists videos_team_idx on public.videos(team_id);
create index if not exists items_program_idx on public.program_items(program_id);
create index if not exists assignments_team_idx on public.assignments(team_id);
create index if not exists completions_member_day_idx on public.completions(member_id, day);

-- ───────────────────────── Hilfsfunktionen ─────────────────────────

create or replace function public.is_member(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where team_id = t and user_id = auth.uid());
$$;

create or replace function public.is_trainer(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where team_id = t and user_id = auth.uid() and role = 'trainer');
$$;

-- Trainer erstellt ein Team und wird automatisch Trainer
create or replace function public.create_team(p_club text, p_team text, p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into teams (club_name, team_name, created_by) values (trim(p_club), trim(p_team), auth.uid()) returning id into t;
  insert into members (team_id, user_id, role, display_name) values (t, auth.uid(), 'trainer', trim(p_name));
  return t;
end $$;

-- Spieler tritt mit Einladungscode bei
create or replace function public.join_team(p_code text, p_name text, p_position text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select id into t from teams where invite_code = upper(trim(p_code));
  if t is null then raise exception 'invalid code'; end if;
  insert into members (team_id, user_id, role, display_name, position)
  values (t, auth.uid(), 'player', trim(p_name), nullif(trim(p_position), ''))
  on conflict (team_id, user_id) do nothing;
  return t;
end $$;

-- Trainer kann einen neuen Einladungscode erzeugen
create or replace function public.rotate_invite_code(p_team uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not is_trainer(p_team) then raise exception 'not allowed'; end if;
  c := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
  update teams set invite_code = c where id = p_team;
  return c;
end $$;

-- ───────────────────────── Zugriffsregeln (RLS) ─────────────────────────

alter table public.teams         enable row level security;
alter table public.members       enable row level security;
alter table public.videos        enable row level security;
alter table public.programs      enable row level security;
alter table public.program_items enable row level security;
alter table public.groups        enable row level security;
alter table public.group_members enable row level security;
alter table public.assignments   enable row level security;
alter table public.completions   enable row level security;

create policy teams_read   on public.teams for select using (is_member(id));
drop policy if exists teams_update on public.teams;
create policy teams_update on public.teams for update using (is_trainer(id));

create policy members_read   on public.members for select using (is_member(team_id));
drop policy if exists members_update on public.members;
create policy members_update on public.members for update using (is_trainer(team_id) or user_id = auth.uid());
drop policy if exists members_delete on public.members;
create policy members_delete on public.members for delete using (is_trainer(team_id) or user_id = auth.uid());

create policy videos_read  on public.videos for select using (is_member(team_id));
drop policy if exists videos_write on public.videos;
create policy videos_write on public.videos for all using (is_trainer(team_id)) with check (is_trainer(team_id));

create policy programs_read  on public.programs for select using (is_member(team_id));
drop policy if exists programs_write on public.programs;
create policy programs_write on public.programs for all using (is_trainer(team_id)) with check (is_trainer(team_id));

drop policy if exists items_read on public.program_items;
create policy items_read on public.program_items for select
  using (exists (select 1 from programs p where p.id = program_id and is_member(p.team_id)));
drop policy if exists items_write on public.program_items;
create policy items_write on public.program_items for all
  using (exists (select 1 from programs p where p.id = program_id and is_trainer(p.team_id)))
  with check (exists (select 1 from programs p where p.id = program_id and is_trainer(p.team_id)));

create policy groups_read  on public.groups for select using (is_member(team_id));
drop policy if exists groups_write on public.groups;
create policy groups_write on public.groups for all using (is_trainer(team_id)) with check (is_trainer(team_id));

drop policy if exists gm_read on public.group_members;
create policy gm_read on public.group_members for select
  using (exists (select 1 from groups g where g.id = group_id and is_member(g.team_id)));
drop policy if exists gm_write on public.group_members;
create policy gm_write on public.group_members for all
  using (exists (select 1 from groups g where g.id = group_id and is_trainer(g.team_id)))
  with check (exists (select 1 from groups g where g.id = group_id and is_trainer(g.team_id)));

create policy assignments_read  on public.assignments for select using (is_member(team_id));
drop policy if exists assignments_write on public.assignments;
create policy assignments_write on public.assignments for all using (is_trainer(team_id)) with check (is_trainer(team_id));

drop policy if exists completions_read on public.completions;
create policy completions_read on public.completions for select
  using (exists (select 1 from assignments a where a.id = assignment_id and is_member(a.team_id)));
drop policy if exists completions_insert on public.completions;
create policy completions_insert on public.completions for insert
  with check (exists (select 1 from members m join assignments a on a.team_id = m.team_id
                      where m.id = member_id and m.user_id = auth.uid() and a.id = assignment_id));
drop policy if exists completions_delete on public.completions;
create policy completions_delete on public.completions for delete
  using (exists (select 1 from members m where m.id = member_id and m.user_id = auth.uid()));

-- ───────────────────────── Video-Speicher ─────────────────────────

insert into storage.buckets (id, name, public, file_size_limit)
values ('videos', 'videos', false, 52428800)
on conflict (id) do nothing;

drop policy if exists videos_storage_read on storage.objects;
create policy videos_storage_read on storage.objects for select
  using (bucket_id = 'videos' and public.is_member(((storage.foldername(name))[1])::uuid));
drop policy if exists videos_storage_insert on storage.objects;
create policy videos_storage_insert on storage.objects for insert
  with check (bucket_id = 'videos' and public.is_trainer(((storage.foldername(name))[1])::uuid));
drop policy if exists videos_storage_delete on storage.objects;
create policy videos_storage_delete on storage.objects for delete
  using (bucket_id = 'videos' and public.is_trainer(((storage.foldername(name))[1])::uuid));

-- ───────────────────────── Rechte für eingeloggte Nutzer ─────────────────────────
-- Neuere Supabase-Projekte vergeben keine Tabellenrechte mehr automatisch.
-- Die RLS-Regeln oben bestimmen trotzdem, wer welche Zeilen sieht.

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.create_team(text, text, text), public.join_team(text, text, text),
  public.rotate_invite_code(uuid), public.is_member(uuid), public.is_trainer(uuid) to authenticated;
revoke execute on function public.create_team(text, text, text), public.join_team(text, text, text),
  public.rotate_invite_code(uuid), public.is_member(uuid), public.is_trainer(uuid) from anon, public;

-- ───────────────────────── Teilen-Links (ohne Login) ─────────────────────────
-- Siehe Migration «public_program_links»: programs.share_token, program_share_token(uuid),
-- public_program(text) für anon, is_shared_video(text) + Storage-Policy videos_storage_shared_read.
alter table public.programs add column if not exists share_token text unique;
