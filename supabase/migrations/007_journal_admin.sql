-- Journal authoring for admin users.
alter table public.journal_entries add column if not exists accent_color text not null default '#07566d' check(accent_color ~ '^#[0-9A-Fa-f]{6}$');
alter table public.journal_entries add column if not exists cover_storage_path text;
drop policy if exists "journal admin manage" on public.journal_entries;
create policy "journal admin manage" on public.journal_entries for all using(public.is_admin()) with check(public.is_admin());
