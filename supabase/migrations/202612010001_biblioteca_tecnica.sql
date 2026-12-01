-- NIVORA Biblioteca Técnica
-- Execute no SQL Editor do Supabase antes de usar upload e consulta de documentos.

create table if not exists public.technical_documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  category text not null check (category in ('comandos','placas','inversores','normas','outros')),
  manufacturer text not null,
  model text not null default '',
  title text not null,
  version text,
  source text,
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null default 'application/pdf',
  file_size bigint not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists technical_documents_company_category_idx
  on public.technical_documents(company_id, category, created_at desc);

alter table public.technical_documents enable row level security;

drop policy if exists "Company members read technical documents" on public.technical_documents;
create policy "Company members read technical documents"
on public.technical_documents for select
to authenticated
using (
  exists (
    select 1 from public.company_members m
    where m.company_id = technical_documents.company_id
      and m.user_id = auth.uid()
  )
);

drop policy if exists "Company managers insert technical documents" on public.technical_documents;
create policy "Company managers insert technical documents"
on public.technical_documents for insert
to authenticated
with check (
  created_by = auth.uid()
  and exists (
    select 1 from public.company_members m
    where m.company_id = technical_documents.company_id
      and m.user_id = auth.uid()
      and m.role in ('administrator','supervisor')
  )
);

drop policy if exists "Company managers delete technical documents" on public.technical_documents;
create policy "Company managers delete technical documents"
on public.technical_documents for delete
to authenticated
using (
  exists (
    select 1 from public.company_members m
    where m.company_id = technical_documents.company_id
      and m.user_id = auth.uid()
      and m.role in ('administrator','supervisor')
  )
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nivora-technical-library', 'nivora-technical-library', false, 20971520, array['application/pdf'])
on conflict (id) do update
set public = false, file_size_limit = 20971520, allowed_mime_types = array['application/pdf'];

drop policy if exists "Company members read technical library files" on storage.objects;
create policy "Company members read technical library files"
on storage.objects for select
to authenticated
using (
  bucket_id = 'nivora-technical-library'
  and exists (
    select 1 from public.company_members m
    where m.company_id::text = split_part(name, '/', 1)
      and m.user_id = auth.uid()
  )
);

drop policy if exists "Company managers upload technical library files" on storage.objects;
create policy "Company managers upload technical library files"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'nivora-technical-library'
  and exists (
    select 1 from public.company_members m
    where m.company_id::text = split_part(name, '/', 1)
      and m.user_id = auth.uid()
      and m.role in ('administrator','supervisor')
  )
);

drop policy if exists "Company managers delete technical library files" on storage.objects;
create policy "Company managers delete technical library files"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'nivora-technical-library'
  and exists (
    select 1 from public.company_members m
    where m.company_id::text = split_part(name, '/', 1)
      and m.user_id = auth.uid()
      and m.role in ('administrator','supervisor')
  )
);
