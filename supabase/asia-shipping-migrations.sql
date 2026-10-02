-- Likenoother Asia shipping setup
-- Run this once in Supabase SQL Editor, in the order shown below.

-- 012: packed parcel measurements for each product variant.
alter table public.product_variants
  add column if not exists shipping_weight_kg numeric check (shipping_weight_kg > 0),
  add column if not exists package_length_cm numeric check (package_length_cm > 0),
  add column if not exists package_width_cm numeric check (package_width_cm > 0),
  add column if not exists package_height_cm numeric check (package_height_cm > 0);

-- Starter profile for lighting variants. The null checks keep later reruns
-- from overwriting measurements you have entered manually.
update public.product_variants as variant
set shipping_weight_kg = 1.5,
    package_length_cm = 30,
    package_width_cm = 20,
    package_height_cm = 15
from public.products as product
join public.categories as category on category.id = product.category_id
where variant.product_id = product.id
  and category.name = 'Lighting'
  and category.published = true
  and variant.shipping_weight_kg is null
  and variant.package_length_cm is null
  and variant.package_width_cm is null
  and variant.package_height_cm is null;

-- 013: save the selected shipping quote on each order.
alter table public.orders
  add column if not exists shipping_country text,
  add column if not exists shipping_zone text,
  add column if not exists shipping_billable_weight_kg numeric,
  add column if not exists shipping_amount int;

-- 014: hold Stripe country mismatches for explicit admin review.
alter type public.order_status add value if not exists 'manual_review' after 'paid';

-- 015: allow the scheduled expiry job to record automatic cancellations.
alter table public.order_status_events drop constraint if exists order_status_events_source_check;
alter table public.order_status_events
  add constraint order_status_events_source_check
  check (source in ('checkout','stripe','admin','migration','system'));
