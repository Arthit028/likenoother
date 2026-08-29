-- Likenoother product administration, draft publishing, media and audit trail.
alter table public.products
  add column if not exists specifications jsonb not null default '[]'::jsonb,
  add column if not exists care_instructions text,
  add column if not exists warranty text,
  add column if not exists shipping_info text,
  add column if not exists designer text,
  add column if not exists experience jsonb not null default '{}'::jsonb,
  add column if not exists configuration_options jsonb not null default '[]'::jsonb,
  add column if not exists published_at timestamptz,
  add column if not exists published_by uuid references public.profiles(id),
  add column if not exists updated_by uuid references public.profiles(id);

alter table public.product_variants
  add column if not exists updated_at timestamptz not null default now();

alter table public.product_media
  add column if not exists role text not null default 'detail'
    check(role in('hero','front','side','detail','lifestyle','packaging')),
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.product_audit_log(
  id uuid primary key default gen_random_uuid(),
  product_id text references public.products(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null check(action in('create','update','duplicate','publish','unpublish','archive','media_upload','media_delete')),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.product_audit_log enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin') $$;

drop policy if exists "catalog admin manage" on public.products;
create policy "catalog admin manage" on public.products for all using(public.is_admin()) with check(public.is_admin());
drop policy if exists "variants admin manage" on public.product_variants;
create policy "variants admin manage" on public.product_variants for all using(public.is_admin()) with check(public.is_admin());
drop policy if exists "media admin manage" on public.product_media;
create policy "media admin manage" on public.product_media for all using(public.is_admin()) with check(public.is_admin());
drop policy if exists "categories admin manage" on public.categories;
create policy "categories admin manage" on public.categories for all using(public.is_admin()) with check(public.is_admin());
drop policy if exists "audit admin read" on public.product_audit_log;
create policy "audit admin read" on public.product_audit_log for select using(public.is_admin());
drop policy if exists "audit admin insert" on public.product_audit_log;
create policy "audit admin insert" on public.product_audit_log for insert with check(public.is_admin());

drop policy if exists "media public read" on public.product_media;
create policy "media public read" on public.product_media for select using(
  exists(select 1 from public.products p where p.id=product_id and p.status='published')
);

insert into public.categories(slug,name,position,published) values
  ('lighting','Lighting',1,true),
  ('objects','Objects',2,true)
on conflict(slug) do update set name=excluded.name,published=true;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('product-media','product-media',false,12582912,array['image/jpeg','image/png','image/webp','image/avif'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "product media admin upload" on storage.objects;
create policy "product media admin upload" on storage.objects for insert to authenticated
with check(bucket_id='product-media' and public.is_admin());
drop policy if exists "product media admin update" on storage.objects;
create policy "product media admin update" on storage.objects for update to authenticated
using(bucket_id='product-media' and public.is_admin()) with check(bucket_id='product-media' and public.is_admin());
drop policy if exists "product media admin delete" on storage.objects;
create policy "product media admin delete" on storage.objects for delete to authenticated
using(bucket_id='product-media' and public.is_admin());
drop policy if exists "product media admin read" on storage.objects;
create policy "product media admin read" on storage.objects for select to authenticated
using(bucket_id='product-media' and public.is_admin());
