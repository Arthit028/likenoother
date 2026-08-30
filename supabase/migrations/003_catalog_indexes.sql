-- Keep public catalog reads fast as products, variants and media grow.
create index if not exists products_published_created_at_idx
  on public.products(status, created_at desc);

create index if not exists product_variants_product_enabled_idx
  on public.product_variants(product_id, enabled);

create index if not exists product_media_product_position_idx
  on public.product_media(product_id, position);
