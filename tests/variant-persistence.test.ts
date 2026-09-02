import test from 'node:test';
import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import { saveAdminProduct } from '../lib/admin/product-repository';
import { productInputSchema } from '../lib/admin/product-schema';

type Row=Record<string,unknown>;
// A small relational fake enforces the FK that previously failed during new-colour saves.
function database(){
  const tables:Record<string,Row[]>={categories:[{id:'lighting',slug:'lighting'}],products:[],product_variants:[],product_media:[],product_config_layers:[],product_audit_log:[]};
  const writes:string[]=[];
  const db={from(table:string){
    let operation='select',payload:Row[]=[],single=false;
    const filters:((row:Row)=>boolean)[]=[];
    const query={
      select(){return query},eq(key:string,value:unknown){filters.push(row=>row[key]===value);return query},in(key:string,values:unknown[]){filters.push(row=>values.includes(row[key]));return query},
      single(){single=true;return query},maybeSingle(){single=true;return query},
      insert(value:Row|Row[]){operation='insert';payload=Array.isArray(value)?value:[value];return query},
      upsert(value:Row|Row[]){operation='upsert';payload=Array.isArray(value)?value:[value];return query},
      update(value:Row){operation='update';payload=[value];return query},delete(){operation='delete';return query},
      then(resolve:(result:{data:Row[]|Row|null;error:Error|null})=>unknown){
        try{
          const matches=(row:Row)=>filters.every(filter=>filter(row));
          if(operation!=='select')writes.push(`${table}:${operation}`);
          if(operation==='delete'){
            if(table==='product_variants'&&tables.product_media.some(media=>tables.product_variants.some(v=>matches(v)&&media.variant_id===v.id)))throw new Error('Deleting linked variant');
            tables[table]=tables[table].filter(row=>!matches(row));
          }
          if(operation==='update')tables[table]=tables[table].map(row=>matches(row)?{...row,...payload[0]}:row);
          if(operation==='insert'||operation==='upsert')for(const item of payload){
            if(table==='product_media'&&item.variant_id&&!tables.product_variants.some(v=>v.id===item.variant_id&&v.product_id===item.product_id))throw new Error('product_media_variant_id_fkey');
            const index=tables[table].findIndex(row=>row.id&&row.id===item.id);
            if(index>=0){if(operation==='insert')throw new Error('Duplicate ID');tables[table][index]={...tables[table][index],...item}}
            else tables[table].push({id:crypto.randomUUID(),...item});
          }
          const data=tables[table].filter(matches);
          return Promise.resolve(resolve({data:single?data[0]||null:data,error:null}));
        }catch(error){return Promise.resolve(resolve({data:null,error:error as Error}))}
      },
    };return query;
  }};
  return {db:db as unknown as SupabaseClient,tables,writes};
}
const id='00000000-0000-4000-8000-000000000001';
function draft(){return productInputSchema.parse({name:'Blue Lamp',slug:'blue-lamp',category:'Lighting',basePrice:2000,leadTime:'Ships in 10 days',shortDescription:'A sculptural blue table lamp.',description:'A sculptural blue table lamp, printed to order.',variants:[{id,sku:'BLUE-01',colorName:'Blue',colorValue:'#0000CC',price:2000,enabled:true}],media:[{variantId:id,storagePath:'blue-lamp/front.webp',altText:'Blue lamp front',position:0,role:'hero'},{variantId:id,storagePath:'blue-lamp/side.webp',altText:'Blue lamp side',position:1,role:'side'}]})}

test('saving a new colour inserts its stable ID before saving both linked photos',async()=>{
  const {db,tables,writes}=database();
  const productId=await saveAdminProduct(db,draft(),'admin');
  assert.equal(productId,'blue-lamp');assert.equal(tables.product_variants[0].id,id);
  assert.deepEqual(tables.product_media.map(m=>m.variant_id),[id,id]);
  assert.ok(writes.indexOf('product_variants:insert')<writes.indexOf('product_media:insert'));
});

test('editing and renaming a saved colour preserves both photo links and IDs',async()=>{
  const {db,tables}=database();const productId=await saveAdminProduct(db,draft(),'admin');
  const source=draft();const media=source.media.map((m,index)=>({...m,id:String(tables.product_media[index].id)}));
  await saveAdminProduct(db,{...source,id:productId,variants:source.variants.map(v=>({...v,colorName:'Ocean Blue'})),media},'admin');
  assert.equal(tables.product_variants.length,1);assert.equal(tables.product_media.length,2);
  assert.equal(tables.product_variants[0].color_name,'Ocean Blue');
  assert.deepEqual(tables.product_media.map(m=>m.variant_id),[id,id]);
});

test('foreign variant IDs and duplicate SKUs are rejected before product writes',async()=>{
  const {db,tables,writes}=database();tables.product_variants.push({id,product_id:'another-lamp',sku:'OTHER-01'});
  await assert.rejects(saveAdminProduct(db,draft(),'admin'),/belongs to another product/);assert.deepEqual(writes,[]);
  tables.product_variants[0]={id:crypto.randomUUID(),product_id:'another-lamp',sku:'BLUE-01'};
  await assert.rejects(saveAdminProduct(db,draft(),'admin'),/SKU is already used/);assert.deepEqual(writes,[]);
});

test('removing a colour can retain its photos as shared without a cascade delete',async()=>{
  const {db,tables}=database();const productId=await saveAdminProduct(db,draft(),'admin');const source=draft();
  const replacement=crypto.randomUUID();
  await saveAdminProduct(db,{...source,id:productId,variants:[{...source.variants[0],id:replacement,sku:'GREEN-01',colorName:'Green'}],media:source.media.map((m,index)=>({...m,id:String(tables.product_media[index].id),variantId:undefined}))},'admin');
  assert.equal(tables.product_media.length,2);assert.deepEqual(tables.product_media.map(m=>m.variant_id),[null,null]);
  assert.equal(tables.product_variants[0].id,replacement);
});
