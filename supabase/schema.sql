-- Home Construction Expense Tracker - Supabase Schema & RLS
-- Run this entire script in the Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)

-- 1. Tables
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  currency text not null default '₹',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('owner', 'editor', 'viewer')) default 'editor',
  created_at timestamptz not null default now(),
  unique (project_id, email)
);

create table if not exists public.phases (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  budget numeric(12, 2),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  color text not null default '#0f766e',
  created_at timestamptz not null default now(),
  unique (project_id, name)
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  phase_id uuid references public.phases(id) on delete set null,
  amount numeric(12, 2) not null check (amount > 0),
  expense_date date not null default current_date,
  note text,
  created_by uuid not null references auth.users(id),
  created_by_email text,
  created_at timestamptz not null default now()
);

create table if not exists public.expense_tags (
  expense_id uuid not null references public.expenses(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (expense_id, tag_id)
);

-- Indexes for fast mobile queries
create index if not exists idx_expenses_project_date on public.expenses (project_id, expense_date desc);
create index if not exists idx_expenses_phase on public.expenses (phase_id);
create index if not exists idx_project_members_user on public.project_members (user_id);

-- 2. Helper Functions for RLS
create or replace function public.is_project_member(p_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.project_members
    where project_id = p_id and user_id = auth.uid()
  );
$$;

create or replace function public.can_edit_project(p_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.project_members
    where project_id = p_id and user_id = auth.uid() and role in ('owner', 'editor')
  );
$$;

create or replace function public.is_project_owner(p_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.project_members
    where project_id = p_id and user_id = auth.uid() and role = 'owner'
  );
$$;

-- 3. RPCs for Project Creation & Claiming Invites
create or replace function public.claim_project_invites()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  user_email text;
begin
  user_email := lower(coalesce(auth.jwt() ->> 'email', ''));
  if user_email = '' then
    return;
  end if;

  update public.project_members
  set user_id = auth.uid()
  where lower(email) = user_email
    and user_id is null;
end;
$$;

create or replace function public.create_house_project(
  project_name text,
  project_currency text default '₹'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_project_id uuid;
  user_email text;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  user_email := lower(coalesce(auth.jwt() ->> 'email', 'owner@local'));

  insert into public.projects (name, currency, created_by)
  values (coalesce(nullif(trim(project_name), ''), 'My House'), coalesce(nullif(trim(project_currency), ''), '₹'), auth.uid())
  returning id into new_project_id;

  insert into public.project_members (project_id, user_id, email, role)
  values (new_project_id, auth.uid(), user_email, 'owner');

  -- Seed default construction phases (stages / floors)
  insert into public.phases (project_id, name, sort_order) values
    (new_project_id, 'Foundation', 1),
    (new_project_id, 'Ground Floor', 2),
    (new_project_id, 'First Floor', 3),
    (new_project_id, 'Terrace & Roofing', 4),
    (new_project_id, 'Plumbing & Electrical', 5),
    (new_project_id, 'Finishing & Interiors', 6),
    (new_project_id, 'Boundary & Exterior', 7);

  -- Seed default tags (Work & Structure, Materials, Labor & Services)
  insert into public.tags (project_id, name, color) values
    (new_project_id, 'Pile Drilling', '#0f766e'),
    (new_project_id, 'Borewell / Well Digging', '#0369a1'),
    (new_project_id, 'Excavation', '#854d0e'),
    (new_project_id, 'Pillars / Columns', '#4338ca'),
    (new_project_id, 'Roofing / Slab', '#6d28d9'),
    (new_project_id, 'Masonry / Walls', '#b91c1c'),
    (new_project_id, 'Plastering', '#c2410c'),
    (new_project_id, 'Waterproofing', '#0e7490'),
    (new_project_id, 'Flooring & Tiles', '#047857'),
    (new_project_id, 'Painting', '#be185d'),
    (new_project_id, 'Cement', '#0f766e'),
    (new_project_id, 'Steel', '#334155'),
    (new_project_id, 'Sand', '#b45309'),
    (new_project_id, 'Aggregate', '#475569'),
    (new_project_id, 'Stone', '#1d4ed8'),
    (new_project_id, 'Bricks', '#b91c1c'),
    (new_project_id, 'Plumbing', '#0e7490'),
    (new_project_id, 'Electrical', '#ca8a04'),
    (new_project_id, 'Hardware', '#6d28d9'),
    (new_project_id, 'Wood & Doors', '#9a3412'),
    (new_project_id, 'Labor', '#1d4ed8'),
    (new_project_id, 'Mason', '#4338ca'),
    (new_project_id, 'Contractor', '#0f766e'),
    (new_project_id, 'Transport', '#0369a1'),
    (new_project_id, 'Equipment / Rent', '#475569'),
    (new_project_id, 'Misc', '#64748b');

  return new_project_id;
end;
$$;

-- 4. Enable Row-Level Security
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.phases enable row level security;
alter table public.tags enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_tags enable row level security;

-- Projects policies
create policy "Members can view projects" on public.projects
  for select using (public.is_project_member(id));

create policy "Owners can update projects" on public.projects
  for update using (public.is_project_owner(id));

create policy "Owners can delete projects" on public.projects
  for delete using (public.is_project_owner(id));

-- Project Members policies
create policy "Members can view team" on public.project_members
  for select using (public.is_project_member(project_id));

create policy "Owners can add members" on public.project_members
  for insert with check (public.is_project_owner(project_id));

create policy "Owners can update members" on public.project_members
  for update using (public.is_project_owner(project_id));

create policy "Owners can remove members" on public.project_members
  for delete using (public.is_project_owner(project_id));

-- Phases policies
create policy "Members can view phases" on public.phases
  for select using (public.is_project_member(project_id));

create policy "Editors can manage phases" on public.phases
  for all using (public.can_edit_project(project_id))
  with check (public.can_edit_project(project_id));

-- Tags policies
create policy "Members can view tags" on public.tags
  for select using (public.is_project_member(project_id));

create policy "Editors can manage tags" on public.tags
  for all using (public.can_edit_project(project_id))
  with check (public.can_edit_project(project_id));

-- Expenses policies
create policy "Members can view expenses" on public.expenses
  for select using (public.is_project_member(project_id));

create policy "Editors can add expenses" on public.expenses
  for insert with check (public.can_edit_project(project_id) and created_by = auth.uid());

create policy "Editors can update expenses" on public.expenses
  for update using (public.can_edit_project(project_id));

create policy "Editors can delete expenses" on public.expenses
  for delete using (public.can_edit_project(project_id));

-- Expense Tags policies
create policy "Members can view expense tags" on public.expense_tags
  for select using (
    exists (
      select 1 from public.expenses e
      where e.id = expense_id and public.is_project_member(e.project_id)
    )
  );

create policy "Editors can manage expense tags" on public.expense_tags
  for all using (
    exists (
      select 1 from public.expenses e
      where e.id = expense_id and public.can_edit_project(e.project_id)
    )
  )
  with check (
    exists (
      select 1 from public.expenses e
      where e.id = expense_id and public.can_edit_project(e.project_id)
    )
  );

-- 5. Explicit Table & Function Grants (required for PostgREST + RLS)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.project_members to authenticated;
grant select, insert, update, delete on public.phases to authenticated;
grant select, insert, update, delete on public.tags to authenticated;
grant select, insert, update, delete on public.expenses to authenticated;
grant select, insert, update, delete on public.expense_tags to authenticated;
grant execute on function public.create_house_project(text, text) to authenticated;
grant execute on function public.claim_project_invites() to authenticated;
grant execute on function public.is_project_member(uuid) to authenticated;
grant execute on function public.can_edit_project(uuid) to authenticated;
grant execute on function public.is_project_owner(uuid) to authenticated;
