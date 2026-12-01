alter table public.companies add column if not exists brand_color text not null default '#167fbd';
alter table public.maintenance_plan_items add column if not exists responsible_name text;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('nivora-company-branding','nivora-company-branding',true,4194304,array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public=true,file_size_limit=4194304,allowed_mime_types=array['image/png','image/jpeg','image/webp'];
drop policy if exists "Public read company branding" on storage.objects;
create policy "Public read company branding" on storage.objects for select to public using (bucket_id='nivora-company-branding');
drop policy if exists "Company managers upload branding" on storage.objects;
create policy "Company managers upload branding" on storage.objects for insert to authenticated with check (
 bucket_id='nivora-company-branding' and exists (
  select 1 from public.company_members m where m.company_id::text=split_part(name,'/',1)
  and m.user_id=auth.uid() and m.role in ('administrator','supervisor')
 )
);
drop policy if exists "Company managers update branding" on storage.objects;
create policy "Company managers update branding" on storage.objects for update to authenticated using (
 bucket_id='nivora-company-branding' and exists (
  select 1 from public.company_members m where m.company_id::text=split_part(name,'/',1)
  and m.user_id=auth.uid() and m.role in ('administrator','supervisor')
 )
) with check (
 bucket_id='nivora-company-branding' and exists (
  select 1 from public.company_members m where m.company_id::text=split_part(name,'/',1)
  and m.user_id=auth.uid() and m.role in ('administrator','supervisor')
 )
);
drop policy if exists "Company managers delete branding" on storage.objects;
create policy "Company managers delete branding" on storage.objects for delete to authenticated using (
 bucket_id='nivora-company-branding' and exists (
  select 1 from public.company_members m where m.company_id::text=split_part(name,'/',1)
  and m.user_id=auth.uid() and m.role in ('administrator','supervisor')
 )
);
