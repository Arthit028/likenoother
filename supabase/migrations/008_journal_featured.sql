alter table public.journal_entries add column if not exists featured boolean not null default false;
