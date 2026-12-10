-- ============================================================================
-- NEW AGE SOLUTIONS (NAS) COMMAND CENTER — SUPABASE SCHEMA & STORAGE SETUP
-- Run this once in your Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Workspace state table (stores jobs, leads, tasks, renewals, documents metadata, settings)
create table if not exists public.nas_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.nas_workspaces enable row level security;

drop policy if exists "Users can read own NAS workspace" on public.nas_workspaces;
create policy "Users can read own NAS workspace"
  on public.nas_workspaces for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own NAS workspace" on public.nas_workspaces;
create policy "Users can insert own NAS workspace"
  on public.nas_workspaces for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own NAS workspace" on public.nas_workspaces;
create policy "Users can update own NAS workspace"
  on public.nas_workspaces for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own NAS workspace" on public.nas_workspaces;
create policy "Users can delete own NAS workspace"
  on public.nas_workspaces for delete
  using (auth.uid() = user_id);

-- 2. Private Storage Bucket for Document Center (PDFs, Sales Decks, Presentations, Proposals)
insert into storage.buckets (id, name, public)
values ('nas-documents', 'nas-documents', false)
on conflict (id) do nothing;

drop policy if exists "NAS docs select own folder" on storage.objects;
create policy "NAS docs select own folder"
  on storage.objects for select
  using (
    bucket_id = 'nas-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "NAS docs insert own folder" on storage.objects;
create policy "NAS docs insert own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'nas-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "NAS docs update own folder" on storage.objects;
create policy "NAS docs update own folder"
  on storage.objects for update
  using (
    bucket_id = 'nas-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "NAS docs delete own folder" on storage.objects;
create policy "NAS docs delete own folder"
  on storage.objects for delete
  using (
    bucket_id = 'nas-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
