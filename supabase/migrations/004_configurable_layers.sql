-- Transparent, aligned image layers for configurable product previews.
create table if not exists public.product_config_layers(
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  option_key text not null,
  choice_value text not null,
  storage_path text not null,
  alt_text text not null,
  layer_order int not null default 0 check(layer_order>=0),
  canvas_width int not null default 1600 check(canvas_width>0),
  canvas_height int not null default 1600 check(canvas_height>0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(product_id, option_key, choice_value)
);

alter table public.product_config_layers enable row level security;
create index if not exists product_config_layers_product_order_idx on public.product_config_layers(product_id, layer_order);
drop policy if exists "config layers admin manage" on public.product_config_layers;
create policy "config layers admin manage" on public.product_config_layers for all using(public.is_admin()) with check(public.is_admin());
drop policy if exists "config layers public read" on public.product_config_layers;
create policy "config layers public read" on public.product_config_layers for select using(exists(select 1 from public.products p where p.id=product_id and p.status='published'));

-- Add the two customer-facing color selectors to the Pivot pilot without changing its price or SKU model.
update public.products p
set configuration_options = coalesce(p.configuration_options, '[]'::jsonb) || jsonb_build_array(
  jsonb_build_object('key','main-color','label','Main part colour','kind','color','choices',jsonb_build_array(
    jsonb_build_object('name','Signal Red','value','signal-red','colorValue','#B21F35'),
    jsonb_build_object('name','Butter','value','butter','colorValue','#F2B521'),
    jsonb_build_object('name','Chalk','value','chalk','colorValue','#E9E5DA')
  )),
  jsonb_build_object('key','second-color','label','Second part colour','kind','color','choices',jsonb_build_array(
    jsonb_build_object('name','Signal Red','value','signal-red','colorValue','#B21F35'),
    jsonb_build_object('name','Butter','value','butter','colorValue','#F2B521'),
    jsonb_build_object('name','Chalk','value','chalk','colorValue','#E9E5DA')
  ))
)
where p.slug='pivot-modular-lamp'
  and not exists (select 1 from jsonb_array_elements(coalesce(p.configuration_options, '[]'::jsonb)) option where option->>'key'='main-color');
