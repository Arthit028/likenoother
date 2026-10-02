import test from 'node:test';
import assert from 'node:assert/strict';
import { products, type Product, type ProductMedia } from '../lib/catalog';
import { isIdeaMedia, resolveVariant, variantGallery, optionsForColor, selectionAvailable } from '../lib/product-variants';
import { cartLineKey, cartLinePrice, readCart } from '../lib/cart';
import { validateCheckoutItem } from '../lib/checkout';
import { productInputSchema } from '../lib/admin/product-schema';
import { withVariantIds, copyVariantMedia, orderVariantMedia } from '../lib/admin/variant-media';

const red='00000000-0000-4000-8000-000000000001',blue='00000000-0000-4000-8000-000000000002';
export const variantProduct:Product={...products[0],status:'published',options:[],variants:[
  {id:red,sku:'RED-01',colorName:'Red',colorValue:'#CC0000',price:1990,enabled:true},
  {id:blue,sku:'BLUE-01',colorName:'Blue',colorValue:'#0000CC',price:2190,enabled:true},
]};
const photo=(id:string,position:number,variantId?:string):ProductMedia=>({id,position,variantId,role:position===0?'hero':'detail',url:`/${id}.webp`,alt:id});
const media=[photo('shared',0),photo('red-front',1,red),photo('blue-front',2,blue),photo('red-side',3,red),photo('dimensions',4)];

test('each colour gallery contains all its photos followed by shared photos only',()=>{
  assert.deepEqual(variantGallery(media,red).map(m=>m.id),['red-front','red-side','shared','dimensions']);
  assert.deepEqual(variantGallery(media,blue).map(m=>m.id),['blue-front','shared','dimensions']);
  assert.deepEqual(variantGallery(media,'unknown').map(m=>m.id),['shared','dimensions']);
  assert.deepEqual(variantGallery(media.filter(m=>m.variantId), 'unknown'),[]);
  assert.deepEqual(variantGallery([...media,media[1]],red).map(m=>m.id),['red-front','red-side','shared','dimensions']);
  assert.equal(media[0].id,'shared');
});

test('Idea photography stays in the story section, never in the product gallery',()=>{
  const idea:ProductMedia={id:'idea-photo',position:1,role:'idea',url:'/idea.webp',alt:'Idea photography'};
  const mislabeledIdea:ProductMedia={id:'legacy-idea-photo',position:2,role:'hero',url:'/api/media/legacy-idea-photo',storagePath:'product/mixboard-image-3.png',alt:'Flex 001 lamp product view'};
  const gallery=variantGallery([media[0],idea,mislabeledIdea,...media.slice(1)],red);
  assert.equal(gallery.some(item=>item.role==='idea'),false);
  assert.equal(isIdeaMedia(mislabeledIdea),true);
  assert.deepEqual(gallery.map(item=>item.id),['red-front','red-side','shared','dimensions']);
});

test('variant IDs survive renames and never fall back from an invalid ID to a matching colour',()=>{
  assert.equal(resolveVariant(variantProduct,{variantId:blue,color:'Old name'})?.sku,'BLUE-01');
  assert.equal(resolveVariant(variantProduct,{variantId:'deleted',color:'Red'}),undefined);
  assert.equal(selectionAvailable({...variantProduct,variants:[]},{color:'Red'}),false);
  assert.equal(resolveVariant({...variantProduct,variants:variantProduct.variants?.map(v=>({...v,enabled:false}))},{variantId:red,color:'Red'}),undefined);
  assert.equal(resolveVariant({...variantProduct,variants:[variantProduct.variants![0],{...variantProduct.variants![1],colorName:'Red'}]},{color:'Red'}),undefined);
});

test('legacy cart lines migrate only when the colour maps unambiguously',()=>{
  const lines=readCart(JSON.stringify([{productId:variantProduct.id,color:'Blue',quantity:2}]),[variantProduct]);
  assert.equal(lines[0].variantId,blue);
  assert.equal(cartLinePrice(variantProduct,lines[0]),2190);
  const renamed=readCart(JSON.stringify([{...lines[0],color:'Old name',unitPrice:1,sku:'forged'}]),[variantProduct]);
  assert.equal(renamed[0].color,'Blue');assert.equal(renamed[0].sku,'BLUE-01');
  assert.equal(cartLinePrice(variantProduct,{...lines[0],variantId:'deleted'}),0);
  assert.deepEqual(readCart('broken JSON',[variantProduct]),[]);
  assert.deepEqual(readCart(JSON.stringify([{...lines[0],quantity:-1}]),[variantProduct]),[]);
});

test('cart identity includes the stable variant ID and canonical option ordering',()=>{
  const line={productId:'lamp',variantId:red,color:'Red',options:{cord:'red',finish:'matte'}};
  assert.equal(cartLineKey(line),cartLineKey({...line,color:'Renamed',options:{finish:'matte',cord:'red'}}));
  assert.notEqual(cartLineKey(line),cartLineKey({...line,variantId:blue}));
});

test('checkout prices and SKUs use database variants, not labels or browser totals',()=>{
  const result=validateCheckoutItem(variantProduct,{productId:variantProduct.id,variantId:blue,color:'Red',quantity:2});
  assert.equal(result.variant.sku,'BLUE-01');assert.equal(result.color.name,'Blue');assert.equal(result.unitAmount,219000);
  assert.equal(validateCheckoutItem(variantProduct,{productId:variantProduct.id,color:'Red',quantity:1}).variant.id,red);
  assert.throws(()=>validateCheckoutItem(variantProduct,{productId:variantProduct.id,variantId:'deleted',color:'Red',quantity:1}),/unavailable/);
  assert.throws(()=>validateCheckoutItem({...variantProduct,status:'draft'},{productId:variantProduct.id,variantId:red,color:'Red',quantity:1}),/no longer available/);
  assert.throws(()=>validateCheckoutItem({...variantProduct,variants:[]},{productId:variantProduct.id,color:'Red',quantity:1}),/unavailable/);
  assert.throws(()=>validateCheckoutItem(variantProduct,{productId:variantProduct.id,variantId:red,color:'Red',quantity:11}),/between 1 and 10/);
});

test('existing configuration surcharges remain intact and colour choices stay in sync',()=>{
  const product:Product={...variantProduct,options:[{key:'main-color',kind:'color',label:'Colour',choices:[{name:'Red',value:'red'},{name:'Blue',value:'blue'}]},{key:'finish',label:'Finish',choices:[{name:'Matte',value:'matte',surcharge:50}]}]};
  const options=optionsForColor(product,'Blue');assert.deepEqual(options,{'main-color':'blue',finish:'matte'});
  assert.equal(validateCheckoutItem(product,{productId:product.id,variantId:blue,color:'Blue',quantity:1,options}).unitAmount,224000);
  assert.throws(()=>validateCheckoutItem(product,{productId:product.id,variantId:blue,color:'Blue',quantity:1,options:{...options,'main-color':'red'}}),/colour options/);
  assert.throws(()=>validateCheckoutItem(product,{productId:product.id,variantId:blue,color:'Blue',quantity:1,options:{...options,extra:'fake'}}),/option/);
});

export const adminProduct=productInputSchema.parse({name:'Colour Lamp',slug:'colour-lamp',category:'Lighting',basePrice:1990,shortDescription:'A lamp in different colours.',description:'A printed lamp with individual colour photographs.',leadTime:'Ships in 10 days',variants:variantProduct.variants,media:[{variantId:red,storagePath:'lamp/red.webp',altText:'Red lamp front',position:0,role:'hero'},{variantId:blue,storagePath:'lamp/blue.webp',altText:'Blue lamp front',position:1,role:'hero'},{storagePath:'lamp/dimensions.webp',altText:'Lamp dimensions',position:2,role:'detail'}]});

test('new colours get IDs before upload; existing IDs remain stable',()=>{
  const source={...adminProduct,variants:adminProduct.variants.map(v=>({...v,id:undefined})),media:[]};
  const assigned=withVariantIds(source);
  assert.ok(assigned.variants.every(v=>v.id));assert.notEqual(assigned.variants[0].id,assigned.variants[1].id);
  assert.deepEqual(withVariantIds(assigned),assigned);
});

test('duplicating a product remaps every colour photo and preserves shared photos',()=>{
  const copied=copyVariantMedia(adminProduct);
  assert.notEqual(copied.variants[0].id,red);
  assert.equal(copied.media[0].variantId,copied.variants[0].id);
  assert.equal(copied.media[1].variantId,copied.variants[1].id);
  assert.equal(copied.media[2].variantId,undefined);
  assert.equal(adminProduct.media[0].variantId,red);
});

test('photo ordering assigns a hero per group without changing colour links',()=>{
  const reordered=orderVariantMedia([adminProduct.media[1],adminProduct.media[0],{...adminProduct.media[0],storagePath:'lamp/red-side.webp'},adminProduct.media[2]]);
  assert.deepEqual(reordered.map(m=>m.role),['hero','hero','detail','hero']);
  assert.deepEqual(reordered.map(m=>m.position),[0,1,2,3]);
  assert.equal(reordered[0].variantId,blue);
});

test('server validation rejects duplicate SKUs, duplicate IDs and foreign colour links',()=>{
  assert.equal(productInputSchema.safeParse({...adminProduct,variants:adminProduct.variants.map(v=>({...v,sku:'SAME'}))}).success,false);
  assert.equal(productInputSchema.safeParse({...adminProduct,variants:adminProduct.variants.map(v=>({...v,id:red}))}).success,false);
  assert.equal(productInputSchema.safeParse({...adminProduct,media:[{...adminProduct.media[0],variantId:'00000000-0000-4000-8000-000000000003'}]}).success,false);
});
