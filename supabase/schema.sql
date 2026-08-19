-- ─────────────────────────────────────────────────────────────
-- WorkTrack Database Schema
-- Run this in Supabase → SQL Editor → New Query
-- ─────────────────────────────────────────────────────────────

-- Profiles (linked to auth.users)
create table if not exists public.profiles (
  id           uuid references auth.users(id) on delete cascade primary key,
  email        text,
  name         text,
  reminder_enabled boolean default false,
  reminder_time    text default '18:00',
  reminder_email   text,
  created_at   timestamptz default now()
);

-- Projects
create table if not exists public.projects (
  id          uuid default gen_random_uuid() primary key,
  user_id     uuid references auth.users(id) on delete cascade not null,
  name        text not null,
  description text,
  deadline    date,
  priority    text default 'medium' check (priority in ('high','medium','low')),
  category    text,
  color       text default '#8b5cf6',
  progress    int default 0 check (progress >= 0 and progress <= 100),
  created_at  timestamptz default now()
);

-- Log entries
create table if not exists public.logs (
  id             uuid default gen_random_uuid() primary key,
  user_id        uuid references auth.users(id) on delete cascade not null,
  project_id     uuid references public.projects(id) on delete cascade not null,
  log_date       date not null,
  completed_work text not null,
  mood           int check (mood >= 1 and mood <= 5),
  notes          text,
  progress       int default 0 check (progress >= 0 and progress <= 100),
  created_at     timestamptz default now()
);

-- Milestones
create table if not exists public.milestones (
  id           uuid default gen_random_uuid() primary key,
  user_id      uuid references auth.users(id) on delete cascade not null,
  project_id   uuid references public.projects(id) on delete cascade not null,
  title        text not null,
  description  text,
  target_date  date,
  completed    boolean default false,
  completed_at timestamptz,
  created_at   timestamptz default now()
);

-- ─── Row Level Security (RLS) ───────────────────────────────
alter table public.profiles   enable row level security;
alter table public.projects   enable row level security;
alter table public.logs       enable row level security;
alter table public.milestones enable row level security;

-- Profiles: users can only see/edit their own
create policy "Users manage own profile"
  on public.profiles for all using (auth.uid() = id);

-- Projects: users can only see/edit their own
create policy "Users manage own projects"
  on public.projects for all using (auth.uid() = user_id);

-- Logs: users can only see/edit their own
create policy "Users manage own logs"
  on public.logs for all using (auth.uid() = user_id);

-- Milestones: users can only see/edit their own
create policy "Users manage own milestones"
  on public.milestones for all using (auth.uid() = user_id);

-- ─── Auto-create profile on signup ─────────────────────────
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, reminder_email)
  values (new.id, new.email, new.email);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── Indexes for performance ───────────────────────────────
create index if not exists idx_logs_user_date    on public.logs(user_id, log_date desc);
create index if not exists idx_logs_project      on public.logs(project_id);
create index if not exists idx_projects_user     on public.projects(user_id);
create index if not exists idx_milestones_project on public.milestones(project_id);
