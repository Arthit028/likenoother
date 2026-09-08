alter table public.journal_entries
  drop constraint if exists journal_entries_journal_media_check;

alter table public.journal_entries
  add constraint journal_entries_journal_media_check
  check (jsonb_typeof(journal_media) = 'array' and jsonb_array_length(journal_media) <= 8);
