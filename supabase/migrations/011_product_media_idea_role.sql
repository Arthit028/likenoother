-- Keep the product media role constraint in sync with the Idea section uploader.
alter table public.product_media
  drop constraint if exists product_media_role_check;

alter table public.product_media
  add constraint product_media_role_check
  check (role in ('hero','front','side','detail','lifestyle','packaging','idea'));
