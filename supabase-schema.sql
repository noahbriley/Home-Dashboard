-- Run this in Supabase SQL Editor to set up the database

-- Projects
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  budget numeric(12,2) not null default 0,
  created_at timestamptz default now()
);

-- Expenses
create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade not null,
  name text not null,
  amount numeric(12,2) not null,
  date date not null,
  category text not null default 'Other',
  created_at timestamptz default now()
);

-- Tasks
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade not null,
  title text not null,
  category text not null default 'Other',
  assigned_to text,
  completed boolean not null default false,
  created_at timestamptz default now()
);

-- Materials
create table if not exists materials (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade not null,
  name text not null,
  estimated_cost numeric(12,2) default 0,
  quantity integer default 1,
  purchased boolean not null default false,
  created_at timestamptz default now()
);

-- Notes (one per project)
create table if not exists notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade not null unique,
  content text default '',
  updated_at timestamptz default now()
);

-- RLS: Enable row level security but allow all authenticated users full access
-- (shared household dashboard — both users see and edit everything)

alter table projects enable row level security;
alter table expenses enable row level security;
alter table tasks enable row level security;
alter table materials enable row level security;
alter table notes enable row level security;

create policy "Authenticated users can do everything on projects"
  on projects for all to authenticated using (true) with check (true);

create policy "Authenticated users can do everything on expenses"
  on expenses for all to authenticated using (true) with check (true);

create policy "Authenticated users can do everything on tasks"
  on tasks for all to authenticated using (true) with check (true);

create policy "Authenticated users can do everything on materials"
  on materials for all to authenticated using (true) with check (true);

create policy "Authenticated users can do everything on notes"
  on notes for all to authenticated using (true) with check (true);
