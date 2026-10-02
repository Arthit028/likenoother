import test from 'node:test';
import assert from 'node:assert/strict';
import { getCheckoutProductById, getCatalogProductById, getCatalogProductBySlug, getCatalogProducts, CatalogUnavailableError } from '../lib/catalog-server';
import { checkoutImageUrl, checkoutRequestSchema, isPaidStoreCheckout } from '../lib/checkout';
import type { Product } from '../lib/catalog';
import { validAdminTransition, validTracking } from '../lib/order';

test('seller notes are optional, trimmed and limited before checkout',()=>{
  const item={productId:'lamp',color:'Chalk',quantity:1};
  assert.equal(checkoutRequestSchema.parse({items:[item]}).note,'');
  assert.equal(checkoutRequestSchema.parse({items:[item],note:'  Please call on arrival.  '}).note,'Please call on arrival.');
  assert.throws(()=>checkoutRequestSchema.parse({items:[item],note:'x'.repeat(501)}));
});

test('Stripe checkout uses the selected colour hero photo as a public URL',()=>{
  const product={media:[
    {id:'shared',role:'hero',url:'/api/media/shared',alt:'Shared',position:0},
    {id:'blue',variantId:'blue-id',role:'hero',url:'/api/media/blue',alt:'Blue',position:0},
    {id:'red',variantId:'red-id',role:'hero',url:'/api/media/red',alt:'Red',position:0},
  ]} as Product;
  assert.equal(checkoutImageUrl(product,'blue-id','https://www.likenoother.studio'),'https://www.likenoother.studio/api/media/blue');
  assert.equal(checkoutImageUrl(product,'missing','https://www.likenoother.studio'),'https://www.likenoother.studio/api/media/shared');
});

test('Stripe checkout accepts customer promotion codes', async()=>{
  const { stripeCheckoutOptions } = await import('../lib/checkout');
  assert.equal((stripeCheckoutOptions as { allow_promotion_codes?: boolean } | undefined)?.allow_promotion_codes, true);
});

test('Stripe checkout accepts only valid final session totals', async()=>{
  const { stripeSessionAmount } = await import('../lib/checkout');
  const readAmount = stripeSessionAmount as ((amount: unknown)=>number|undefined) | undefined;
  assert.equal(typeof readAmount, 'function');
  assert.equal(readAmount?.(875000), 875000);
  assert.equal(readAmount?.(null), undefined);
  assert.equal(readAmount?.(-1), undefined);
});

test('the confirmation page accepts only completed paid store sessions',()=>{
  assert.equal(isPaidStoreCheckout({status:'complete',payment_status:'paid',metadata:{store:'likenother'}}),true);
  assert.equal(isPaidStoreCheckout({status:'open',payment_status:'unpaid',metadata:{store:'likenother'}}),false);
  assert.equal(isPaidStoreCheckout({status:'complete',payment_status:'paid',metadata:{store:'another'}}),false);
});

test('admin fulfilment follows the forward workflow and requires secure tracking',()=>{
  assert.equal(validAdminTransition('paid','in_production'),true);
  assert.equal(validAdminTransition('in_production','ready_to_ship'),true);
  assert.equal(validAdminTransition('ready_to_ship','shipped'),true);
  assert.equal(validAdminTransition('paid','shipped'),false);
  assert.equal(validAdminTransition('shipped','ready_to_ship'),false);
  assert.equal(validTracking('TH12345','https://courier.example/track/TH12345'),true);
  assert.equal(validTracking('TH12345','http://courier.example/track/TH12345'),false);
  assert.equal(validTracking('','https://courier.example'),false);
});

test('checkout never uses demo products or the storefront cache when Supabase is unavailable',async()=>{
  const keys=['NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','NEXT_PUBLIC_SUPABASE_ANON_KEY'] as const;
  const original=keys.map(key=>process.env[key]);const originalFetch=globalThis.fetch;
  try{
    keys.forEach(key=>delete process.env[key]);
    assert.ok((await getCatalogProducts()).length>0); // Local preview only.
    await assert.rejects(getCheckoutProductById('pivot'),CatalogUnavailableError);
    process.env.NEXT_PUBLIC_SUPABASE_URL='https://catalog-test.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='test-public-key';
    globalThis.fetch=async()=>Response.json({message:'Database unavailable'},{status:503});
    await assert.rejects(getCheckoutProductById('pivot'),CatalogUnavailableError);
    await assert.rejects(getCatalogProductBySlug('pivot'),CatalogUnavailableError);
    await assert.rejects(getCatalogProductById('pivot'),CatalogUnavailableError);
    globalThis.fetch=async()=>{throw new Error('fetch failed')};
    await assert.rejects(getCheckoutProductById('pivot'),CatalogUnavailableError);
    let calls=0;
    globalThis.fetch=async input=>{
      calls++;const url=new URL(String(input));
      assert.equal(url.searchParams.get('id'),'eq.pivot');assert.equal(url.searchParams.get('status'),'eq.published');
      return Response.json({id:'pivot',slug:'pivot',name:'Database lamp',status:'published',product_variants:[{id:'00000000-0000-4000-8000-000000000001',sku:'DB-LAMP',color_name:'Red',color_value:'#CC0000',enabled:true,price:calls*2000}]});
    };
    assert.equal((await getCheckoutProductById('pivot'))?.price,2000);
    assert.equal((await getCheckoutProductById('pivot'))?.price,4000);assert.equal(calls,2);
    globalThis.fetch=async()=>Response.json(null);
    assert.equal(await getCheckoutProductById('pivot'),undefined);
  }finally{keys.forEach((key,index)=>{if(original[index]===undefined)delete process.env[key];else process.env[key]=original[index]});globalThis.fetch=originalFetch}
});

test('storefront catalog reads do not keep a private five-minute copy',async()=>{
  const keys=['NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'] as const;
  const original=keys.map(key=>process.env[key]),originalFetch=globalThis.fetch;
  try{
    process.env.NEXT_PUBLIC_SUPABASE_URL='https://catalog-test.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='test-public-key';
    let version=0;
    globalThis.fetch=async()=>{
      version++;
      return Response.json([{id:`fresh-${version}`,slug:`fresh-${version}`,name:`Fresh ${version}`,status:'published',base_price:2000,product_variants:[{id:`00000000-0000-4000-8000-00000000000${version}`,sku:`FRESH-${version}`,color_name:'Blue',color_value:'#0000CC',enabled:true,price:2000}]}]);
    };
    assert.equal((await getCatalogProducts())[0].name,'Fresh 1');
    assert.equal((await getCatalogProducts())[0].name,'Fresh 2');
    assert.equal(version,2);
  }finally{keys.forEach((key,index)=>{if(original[index]===undefined)delete process.env[key];else process.env[key]=original[index]});globalThis.fetch=originalFetch}
});

test('a temporary catalog failure is retried on the next page regeneration',async()=>{
  const keys=['NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'] as const;
  const original=keys.map(key=>process.env[key]),originalFetch=globalThis.fetch;
  try{
    process.env.NEXT_PUBLIC_SUPABASE_URL='https://catalog-test.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='test-public-key';
    let healthy=false;
    globalThis.fetch=async()=>healthy?Response.json([{id:'recovered',slug:'recovered',name:'Recovered product',status:'published',base_price:2000,product_variants:[]}]):Response.json({message:'Unavailable'},{status:503});
    assert.ok((await getCatalogProducts()).some(product=>product.id==='pivot'));
    healthy=true;
    assert.equal((await getCatalogProducts())[0].name,'Recovered product');
  }finally{keys.forEach((key,index)=>{if(original[index]===undefined)delete process.env[key];else process.env[key]=original[index]});globalThis.fetch=originalFetch}
});
