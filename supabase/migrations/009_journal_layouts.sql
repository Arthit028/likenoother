alter table public.journal_entries
  add column if not exists layout_style text not null default 'editorial-flow',
  add column if not exists body_2 text,
  add column if not exists body_3 text,
  add column if not exists journal_media jsonb not null default '[]'::jsonb;

alter table public.journal_entries
  drop constraint if exists journal_entries_layout_style_check;
alter table public.journal_entries
  add constraint journal_entries_layout_style_check
  check (layout_style in ('editorial-flow', 'split-story', 'gallery-led'));

alter table public.journal_entries
  drop constraint if exists journal_entries_journal_media_check;
alter table public.journal_entries
  add constraint journal_entries_journal_media_check
  check (jsonb_typeof(journal_media) = 'array' and jsonb_array_length(journal_media) <= 5);

update public.journal_entries
set journal_media = jsonb_build_array(
  jsonb_build_object(
    'storagePath', cover_storage_path,
    'alt', title,
    'caption', ''
  )
)
where cover_storage_path is not null
  and jsonb_array_length(journal_media) = 0;
