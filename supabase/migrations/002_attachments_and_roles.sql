-- Add role and strengths to profiles
alter table public.profiles add column if not exists role text;
alter table public.profiles add column if not exists strengths text[] default '{}';

-- Attachments table (files uploaded OR external links like Google Docs)
create table if not exists public.attachments (
  id uuid default gen_random_uuid() primary key,
  task_id uuid references public.tasks(id) on delete cascade,
  idea_id uuid references public.ideas(id) on delete cascade,
  space_id uuid references public.spaces(id) on delete cascade,
  title text not null,
  url text not null,
  kind text not null default 'link' check (kind in ('link', 'file', 'google_doc', 'notion', 'figma', 'youtube')),
  file_path text,           -- path in Supabase Storage if kind = file
  mime_type text,
  size_bytes bigint,
  uploaded_by uuid references public.profiles(id) not null,
  created_at timestamptz default now() not null,
  check (
    (task_id is not null)::int + (idea_id is not null)::int + (space_id is not null)::int >= 1
  )
);

alter table public.attachments enable row level security;

create policy "Attachments viewable by authenticated" on public.attachments for select to authenticated using (true);
create policy "Attachments insertable by authenticated" on public.attachments for insert to authenticated with check (true);
create policy "Attachments deletable by uploader" on public.attachments for delete to authenticated using (auth.uid() = uploaded_by);

alter publication supabase_realtime add table public.attachments;

-- Idea connections (for the graph)
create table if not exists public.idea_connections (
  id uuid default gen_random_uuid() primary key,
  source_idea_id uuid references public.ideas(id) on delete cascade not null,
  target_idea_id uuid references public.ideas(id) on delete cascade not null,
  relationship text not null default 'related' check (relationship in ('related', 'supports', 'conflicts', 'blocks', 'enables')),
  note text,
  created_by uuid references public.profiles(id) not null,
  created_at timestamptz default now() not null,
  unique (source_idea_id, target_idea_id)
);

alter table public.idea_connections enable row level security;

create policy "Connections viewable by authenticated" on public.idea_connections for select to authenticated using (true);
create policy "Connections insertable by authenticated" on public.idea_connections for insert to authenticated with check (true);
create policy "Connections deletable by creator" on public.idea_connections for delete to authenticated using (auth.uid() = created_by);
create policy "Connections updatable by creator" on public.idea_connections for update to authenticated using (auth.uid() = created_by);

alter publication supabase_realtime add table public.idea_connections;

-- Storage bucket for attachments
insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', true)
on conflict (id) do nothing;

-- Storage policies
create policy "Authenticated users can upload"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'attachments');

create policy "Attachments publicly readable"
  on storage.objects for select
  to public
  using (bucket_id = 'attachments');

create policy "Users can delete their uploads"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'attachments' and auth.uid()::text = (storage.foldername(name))[1]);
