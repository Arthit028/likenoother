export const journalLayoutStyles = ['editorial-flow', 'split-story', 'gallery-led'] as const;

export type JournalLayoutStyle = (typeof journalLayoutStyles)[number];

export type JournalPhoto = {
  storagePath: string;
  alt: string;
  caption: string;
};

export type JournalContentSource = {
  body?: string;
  body2?: string;
  body3?: string;
  photos?: JournalPhoto[];
};

export type JournalContentBlock =
  | { type: 'body'; value: string; index: number }
  | { type: 'photo'; value: JournalPhoto; index: number };

export function buildJournalContentBlocks(source: JournalContentSource): JournalContentBlock[] {
  const bodies = [source.body, source.body2, source.body3];
  const photos = (source.photos || []).slice(0, 8);
  const sequence: Array<JournalContentBlock | null> = [
    photos[0] ? { type: 'photo', value: photos[0], index: 0 } : null,
    bodies[0]?.trim() ? { type: 'body', value: bodies[0].trim(), index: 0 } : null,
    photos[1] ? { type: 'photo', value: photos[1], index: 1 } : null,
    bodies[1]?.trim() ? { type: 'body', value: bodies[1].trim(), index: 1 } : null,
    photos[2] ? { type: 'photo', value: photos[2], index: 2 } : null,
    bodies[2]?.trim() ? { type: 'body', value: bodies[2].trim(), index: 2 } : null,
    photos[3] ? { type: 'photo', value: photos[3], index: 3 } : null,
    photos[4] ? { type: 'photo', value: photos[4], index: 4 } : null,
    photos[5] ? { type: 'photo', value: photos[5], index: 5 } : null,
    photos[6] ? { type: 'photo', value: photos[6], index: 6 } : null,
    photos[7] ? { type: 'photo', value: photos[7], index: 7 } : null,
  ];
  return sequence.filter((block): block is JournalContentBlock => Boolean(block));
}
