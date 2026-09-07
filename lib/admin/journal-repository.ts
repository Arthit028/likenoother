import type { SupabaseClient } from '@supabase/supabase-js';
import { journalInputSchema, type JournalInput } from './journal-schema';
import type { JournalPhoto, JournalLayoutStyle } from '@/lib/journal-layout';

type JournalRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  body_2?: string | null;
  body_3?: string | null;
  tag: string | null;
  accent_color?: string | null;
  cover_storage_path?: string | null;
  published: boolean;
  featured?: boolean;
  layout_style?: JournalLayoutStyle | null;
  journal_media?: unknown;
  published_at: string | null;
  updated_at: string;
};

const baseSelect = 'id,slug,title,excerpt,body,tag,published,featured,published_at,updated_at';
const select = `${baseSelect},accent_color,cover_storage_path,layout_style,body_2,body_3,journal_media`;
const optionalColumns = ['featured', 'accent_color', 'cover_storage_path', 'layout_style', 'body_2', 'body_3', 'journal_media'] as const;
const missingAdminColumns = (error: { code?: string; message?: string } | null) => Boolean(error && (/accent_color|cover_storage_path|featured|layout_style|body_2|body_3|journal_media/.test(error.message || '') && (error.code === '42703' || error.code === 'PGRST204' || /schema cache|column .* does not exist/i.test(error.message || ''))));
const journalSchemaMessage = 'Journal fields are not configured. Run the latest journal migrations in your Supabase project, then try again.';

function parsePhotos(row:JournalRow):JournalPhoto[]{
  if(Array.isArray(row.journal_media)) return row.journal_media.flatMap(value=>{
    if(!value||typeof value!=='object')return [];
    const item=value as Record<string,unknown>;
    return typeof item.storagePath==='string'&&typeof item.alt==='string'?[{storagePath:item.storagePath,alt:item.alt,caption:typeof item.caption==='string'?item.caption:''}]:[];
  }).slice(0,5);
  return row.cover_storage_path?[{storagePath:row.cover_storage_path,alt:row.title,caption:''}]:[];
}

const map = (row: JournalRow): JournalInput => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  excerpt: row.excerpt,
  body: row.body,
  body2: row.body_2 || '',
  body3: row.body_3 || '',
  tag: row.tag || 'Studio',
  color: row.accent_color || '#07566d',
  published: row.published,
  featured: row.featured || false,
  layoutStyle: row.layout_style || 'editorial-flow',
  photos: parsePhotos(row),
  coverStoragePath: row.cover_storage_path || undefined,
});

function withoutMissingColumn(row: Record<string, unknown>, error: { message?: string } | null) {
  const message = error?.message || '';
  const missing = optionalColumns.find(column => message.includes(column));
  if (!missing || !(missing in row)) return null;
  const next = { ...row };
  delete next[missing];
  return next;
}

function needsMissingColumn(input: JournalInput, error: { message?: string } | null) {
  const message = error?.message || '';
  if (message.includes('featured')) return Boolean(input.featured);
  if (message.includes('accent_color')) return input.color.toLowerCase() !== '#07566d';
  if (message.includes('cover_storage_path')) return Boolean(input.coverStoragePath);
  if (message.includes('layout_style')) return input.layoutStyle !== 'editorial-flow';
  if (message.includes('body_2')) return Boolean(input.body2);
  if (message.includes('body_3')) return Boolean(input.body3);
  if (message.includes('journal_media')) return Boolean(input.photos.length);
  return true;
}

export async function listAdminJournal(db: SupabaseClient) {
  const result = await db.from('journal_entries').select(select).order('updated_at', { ascending: false });
  if (!missingAdminColumns(result.error)) {
    if (result.error) throw result.error;
    return (result.data || []).map(row => map(row as JournalRow));
  }
  const legacy = await db.from('journal_entries').select('id,slug,title,excerpt,body,tag,published,published_at,updated_at').order('updated_at', { ascending: false });
  if (legacy.error) throw legacy.error;
  return (legacy.data || []).map(row => map(row as JournalRow));
}

export async function getAdminJournal(db: SupabaseClient, id: string) {
  const result = await db.from('journal_entries').select(select).eq('id', id).maybeSingle();
  if (!missingAdminColumns(result.error)) {
    if (result.error) throw result.error;
    return result.data ? map(result.data as JournalRow) : null;
  }
  const legacy = await db.from('journal_entries').select('id,slug,title,excerpt,body,tag,published,published_at,updated_at').eq('id', id).maybeSingle();
  if (legacy.error) throw legacy.error;
  return legacy.data ? map(legacy.data as JournalRow) : null;
}

export async function saveAdminJournal(db: SupabaseClient, input: JournalInput) {
  input = journalInputSchema.parse(input);
  const coreRow: Record<string, unknown> = {
    slug: input.slug,
    title: input.title,
    excerpt: input.excerpt,
    body: input.body,
    body_2: input.body2 || null,
    body_3: input.body3 || null,
    tag: input.tag,
    published: input.published,
    published_at: input.published ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };
  const row: Record<string, unknown> = {
    ...coreRow,
    featured: input.featured,
    accent_color: input.color,
    cover_storage_path: input.photos[0]?.storagePath || input.coverStoragePath || null,
    layout_style: input.layoutStyle,
    journal_media: input.photos,
  };
  let candidate = row;

  for (let attempt = 0; attempt <= optionalColumns.length; attempt += 1) {
    if (input.id) {
      const result = await db.from('journal_entries').update(candidate).eq('id', input.id);
      if (!result.error) return input.id;
      if (!missingAdminColumns(result.error)) throw result.error;
      if (needsMissingColumn(input, result.error)) throw new Error(journalSchemaMessage);
      const next = withoutMissingColumn(candidate, result.error);
      if (!next) throw result.error;
      candidate = next;
      continue;
    }

    const result = await db.from('journal_entries').insert(candidate).select('id').single();
    if (!result.error && result.data?.id) return result.data.id as string;
    if (!missingAdminColumns(result.error)) throw result.error || new Error('Could not save the journal entry.');
    if (needsMissingColumn(input, result.error)) throw new Error(journalSchemaMessage);
    const next = withoutMissingColumn(candidate, result.error);
    if (!next) throw result.error;
    candidate = next;
  }

  throw new Error(journalSchemaMessage);
}

export async function publishAdminJournal(db: SupabaseClient, id: string) {
  const entry=await getAdminJournal(db,id);
  if(!entry)throw new Error('Journal entry not found.');
  if(!entry.photos.length&&!entry.coverStoragePath)throw new Error('Add at least one journal photo before publishing.');
  const { error } = await db.from('journal_entries').update({ published: true, published_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

export async function deleteAdminJournal(db: SupabaseClient, id: string) {
  const entry = await getAdminJournal(db, id);
  if (!entry) return null;
  const paths=[...new Set([entry.coverStoragePath,...entry.photos.map(photo=>photo.storagePath)].filter((path):path is string=>Boolean(path)))];
  if (paths.length) {
    const { error } = await db.storage.from('product-media').remove(paths);
    if (error) throw error;
  }
  const { error } = await db.from('journal_entries').delete().eq('id', id);
  if (error) throw error;
  return entry;
}
