-- Media assets table for TheArtCart CMS
-- Stores uploaded files/documents used across the platform (quotes, designs, orders, general)

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  bucket_id text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0),
  checksum text,
  scope text not null default 'general',
  project_id uuid references public.profiles(id) on delete set null,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists media_assets_scope_idx on public.media_assets (scope);
create index if not exists media_assets_project_id_idx on public.media_assets (project_id);
create index if not exists media_assets_uploaded_by_idx on public.media_assets (uploaded_by);
create index if not exists media_assets_created_at_idx on public.media_assets (created_at desc);