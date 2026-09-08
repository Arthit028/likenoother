import { z } from 'zod';
import { journalLayoutStyles } from '@/lib/journal-layout';

export const journalPhotoSchema=z.object({
  storagePath:z.string().trim().min(1).max(500),
  alt:z.string().trim().min(2,'Add useful alternative text.').max(240),
  caption:z.string().trim().max(300).optional().default(''),
});

export const journalInputSchema=z.object({
  id:z.string().uuid().optional(),
  slug:z.string().trim().min(2,'Add a slug.').max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/,'Use lowercase letters, numbers, and hyphens.'),
  title:z.string().trim().min(3,'Add a title.').max(180),
  excerpt:z.string().trim().min(10,'Add a short excerpt.').max(360),
  body:z.string().trim().min(20,'Add body 1.'),
  body2:z.string().trim().max(30000).optional().default(''),
  body3:z.string().trim().max(30000).optional().default(''),
  tag:z.string().trim().min(2,'Add a tag.').max(60),
  color:z.string().regex(/^#[0-9a-fA-F]{6}$/,'Choose a valid accent colour.'),
  published:z.boolean().default(false),
  featured:z.boolean().default(false),
  layoutStyle:z.enum(journalLayoutStyles).default('editorial-flow'),
  photos:z.array(journalPhotoSchema).max(8,'A journal can have up to eight photos.').default([]),
  coverStoragePath:z.string().max(500).optional(),
});
export type JournalInput=z.infer<typeof journalInputSchema>;
