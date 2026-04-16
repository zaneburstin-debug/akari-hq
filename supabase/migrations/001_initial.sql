-- Akari HQ Database Schema

-- Profiles (auto-synced from auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  display_name text,
  avatar_url text,
  created_at timestamptz default now() not null
);

alter table public.profiles enable row level security;

create policy "Profiles are viewable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, split_part(new.email, '@', 1));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Spaces
create table public.spaces (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  icon text,
  color text,
  created_by uuid references public.profiles(id) not null,
  created_at timestamptz default now() not null
);

alter table public.spaces enable row level security;

create policy "Spaces are viewable by authenticated users"
  on public.spaces for select to authenticated using (true);

create policy "Authenticated users can create spaces"
  on public.spaces for insert to authenticated with check (true);

create policy "Authenticated users can update spaces"
  on public.spaces for update to authenticated using (true);

create policy "Authenticated users can delete spaces"
  on public.spaces for delete to authenticated using (true);

-- Tasks
create table public.tasks (
  id uuid default gen_random_uuid() primary key,
  space_id uuid references public.spaces(id) on delete cascade not null,
  title text not null,
  description text,
  status text default 'todo' not null check (status in ('todo', 'in_progress', 'in_review', 'done')),
  priority text default 'medium' not null check (priority in ('urgent', 'high', 'medium', 'low')),
  assignee_id uuid references public.profiles(id),
  due_date date,
  position integer default 0,
  created_by uuid references public.profiles(id) not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table public.tasks enable row level security;

create policy "Tasks are viewable by authenticated users"
  on public.tasks for select to authenticated using (true);

create policy "Authenticated users can create tasks"
  on public.tasks for insert to authenticated with check (true);

create policy "Authenticated users can update tasks"
  on public.tasks for update to authenticated using (true);

create policy "Authenticated users can delete tasks"
  on public.tasks for delete to authenticated using (true);

-- Auto-update updated_at
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger tasks_updated_at
  before update on public.tasks
  for each row execute procedure public.update_updated_at();

-- Labels
create table public.labels (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  color text not null default '#888'
);

create table public.task_labels (
  task_id uuid references public.tasks(id) on delete cascade,
  label_id uuid references public.labels(id) on delete cascade,
  primary key (task_id, label_id)
);

alter table public.labels enable row level security;
alter table public.task_labels enable row level security;

create policy "Labels viewable by authenticated" on public.labels for select to authenticated using (true);
create policy "Labels insertable by authenticated" on public.labels for insert to authenticated with check (true);
create policy "Task labels viewable by authenticated" on public.task_labels for select to authenticated using (true);
create policy "Task labels insertable by authenticated" on public.task_labels for insert to authenticated with check (true);

-- Ideas
create table public.ideas (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  body text,
  tags text[] default '{}',
  created_by uuid references public.profiles(id) not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table public.ideas enable row level security;

create policy "Ideas viewable by authenticated" on public.ideas for select to authenticated using (true);
create policy "Ideas insertable by authenticated" on public.ideas for insert to authenticated with check (true);
create policy "Ideas updatable by authenticated" on public.ideas for update to authenticated using (true);
create policy "Ideas deletable by authenticated" on public.ideas for delete to authenticated using (true);

create trigger ideas_updated_at
  before update on public.ideas
  for each row execute procedure public.update_updated_at();

-- Comments
create table public.comments (
  id uuid default gen_random_uuid() primary key,
  task_id uuid references public.tasks(id) on delete cascade,
  idea_id uuid references public.ideas(id) on delete cascade,
  body text not null,
  author_id uuid references public.profiles(id) not null,
  created_at timestamptz default now() not null,
  check (
    (task_id is not null and idea_id is null) or
    (task_id is null and idea_id is not null)
  )
);

alter table public.comments enable row level security;

create policy "Comments viewable by authenticated" on public.comments for select to authenticated using (true);
create policy "Comments insertable by authenticated" on public.comments for insert to authenticated with check (true);
create policy "Comments deletable by author" on public.comments for delete to authenticated using (auth.uid() = author_id);

-- Activity log
create table public.activity (
  id uuid default gen_random_uuid() primary key,
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  actor_id uuid references public.profiles(id) not null,
  metadata jsonb,
  created_at timestamptz default now() not null
);

alter table public.activity enable row level security;

create policy "Activity viewable by authenticated" on public.activity for select to authenticated using (true);
create policy "Activity insertable by authenticated" on public.activity for insert to authenticated with check (true);

-- Enable realtime
alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.spaces;
alter publication supabase_realtime add table public.ideas;
alter publication supabase_realtime add table public.comments;
alter publication supabase_realtime add table public.activity;
