import test from 'node:test';
import assert from 'node:assert/strict';
import { journalInputSchema } from '../lib/admin/journal-schema';
import { buildJournalContentBlocks } from '../lib/journal-layout';

const photos=Array.from({length:8},(_,index)=>({storagePath:`story/journal/${index}.jpg`,alt:`Photo ${index+1}`,caption:''}));

test('journal validation supports three layouts and no more than eight photos',()=>{
  const base={slug:'test-story',title:'Test story',excerpt:'A useful journal introduction.',body:'A complete first body with enough detail.',tag:'Studio',color:'#07566d',published:false,featured:false,photos};
  for(const layoutStyle of ['editorial-flow','split-story','gallery-led'] as const)assert.equal(journalInputSchema.parse({...base,layoutStyle}).layoutStyle,layoutStyle);
  assert.equal(journalInputSchema.safeParse({...base,photos:[...photos,{storagePath:'story/journal/9.jpg',alt:'Photo 9',caption:''}]}).success,false);
  assert.equal(journalInputSchema.safeParse({...base,body:''}).success,true);
});

test('missing optional bodies collapse without leaving gaps between photos',()=>{
  const blocks=buildJournalContentBlocks({body:'Body one is present.',body2:'Body two is present.',body3:'',photos});
  assert.deepEqual(blocks.map(block=>`${block.type}-${block.index}`),['photo-0','body-0','photo-1','body-1','photo-2','photo-3','photo-4','photo-5','photo-6','photo-7']);
});
