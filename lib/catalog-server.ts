import { createClient } from '@supabase/supabase-js';
import { formatProductName, products as fallbackProducts, type ConfigOption, type Product, type ProductExperience, type ProductMedia } from '@/lib/catalog';

type DbVariant={id:string;sku:string;color_name:string;color_value:string;size:string|null;price:number;enabled:boolean;updated_at:string};
type DbMedia={id:string;variant_id:string|null;role:ProductMedia['role'];alt_text:string;storage_path:string;position:number};
type DbConfigLayer={id:string;option_key:string;choice_value:string;storage_path:string;alt_text:string;layer_order:number;canvas_width:number;canvas_height:number};
type DbProduct={
  id:string;slug:string;name:string;short_description:string;description:string;base_price:number;lead_time:string;
  dimensions:string|null;material:string|null;specifications:unknown;care_instructions:string|null;warranty:string|null;
  shipping_info:string|null;designer:string|null;experience:unknown;configuration_options:unknown;status:Product['status'];
  featured:boolean;is_new:boolean;seo_title:string|null;seo_description:string|null;
  categories:{name:string}|{name:string}[]|null;product_variants:DbVariant[]|null;product_media:DbMedia[]|null;product_config_layers:DbConfigLayer[]|null;
};

const productSelect='id,slug,name,short_description,description,base_price,lead_time,dimensions,material,specifications,care_instructions,warranty,shipping_info,designer,experience,configuration_options,status,featured,is_new,seo_title,seo_description,categories(name),product_variants(id,sku,color_name,color_value,size,price,enabled,updated_at),product_media(id,variant_id,role,alt_text,storage_path,position),product_config_layers(id,option_key,choice_value,storage_path,alt_text,layer_order,canvas_width,canvas_height)';

const CATALOG_REQUEST_TIMEOUT_MS=2500;

export class CatalogUnavailableError extends Error {
  constructor(){super('We could not verify current product prices. Please try checkout again shortly.')}
}

// Payments must bypass the storefront cache and must never use demo products.
export async function getCheckoutProductById(id:string){
  const db=getCatalogDb();if(!db)throw new CatalogUnavailableError();
  try{
    const {data,error}=await withCatalogTimeout(db.from('products').select(productSelect).eq('id',id).eq('status','published').maybeSingle());
    if(error)throw error;
    return data?mapCatalogProduct(data as unknown as DbProduct):undefined;
  }catch{throw new CatalogUnavailableError()}
}

function withCatalogTimeout<T>(request:PromiseLike<T>,timeoutMs=CATALOG_REQUEST_TIMEOUT_MS):Promise<T>{
  let timer:ReturnType<typeof setTimeout>;
  const timeout=new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Catalog request timed out.')),timeoutMs)});
  return Promise.race([Promise.resolve(request),timeout]).finally(()=>clearTimeout(timer));
}

function fetchCatalog(input:RequestInfo|URL,init?:RequestInit){
  const controller=new AbortController();
  const upstream=init?.signal;
  const abortUpstream=()=>controller.abort(upstream?.reason);
  if(upstream?.aborted)abortUpstream();
  else upstream?.addEventListener('abort',abortUpstream,{once:true});
  const timer=setTimeout(()=>controller.abort(new Error('Catalog request timed out.')),CATALOG_REQUEST_TIMEOUT_MS);
  return fetch(input,{...init,signal:controller.signal}).finally(()=>{
    clearTimeout(timer);upstream?.removeEventListener('abort',abortUpstream);
  });
}

function getCatalogDb(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url&&key?createClient(url,key,{global:{fetch:fetchCatalog},auth:{persistSession:false,autoRefreshToken:false}}):null;
}

function stringArray(value:unknown){return Array.isArray(value)?value.filter((item):item is string=>typeof item==='string'):[]}
function objectValue<T>(value:unknown,fallback:T):T{return value&&typeof value==='object'&&!Array.isArray(value)?value as T:fallback}

export function mapCatalogProduct(row:DbProduct):Product{
  const variants=[...(row.product_variants||[])].sort((a,b)=>a.updated_at.localeCompare(b.updated_at)).filter(v=>v.enabled);
  const category=Array.isArray(row.categories)?row.categories[0]?.name:row.categories?.name;
  const experienceData=objectValue<{concept?:string;process?:string[];modular?:string[]}>(row.experience,{});
  const experience:ProductExperience={concept:experienceData.concept||row.short_description,designer:row.designer||'Likenoother Studio',process:stringArray(experienceData.process),modular:stringArray(experienceData.modular),technical:stringArray(row.specifications)};
  const colors=variants.length?Array.from(new Map(variants.map(v=>[v.color_name,{name:v.color_name,value:v.color_value}])).values()):[{name:'Standard',value:'#c8c4bc'}];
  const media=(row.product_media||[]).sort((a,b)=>a.position-b.position).map(item=>({id:item.id,variantId:item.variant_id||undefined,role:item.role,url:`/api/media/${item.id}`,alt:item.alt_text,storagePath:item.storage_path,position:item.position}));
  const configLayers=(row.product_config_layers||[]).sort((a,b)=>a.layer_order-b.layer_order).map(item=>({id:item.id,optionKey:item.option_key,choiceValue:item.choice_value,url:`/api/config-media/${item.id}`,alt:item.alt_text,position:item.layer_order,layerOrder:item.layer_order,canvasWidth:item.canvas_width,canvasHeight:item.canvas_height}));
  return{id:row.id,slug:row.slug,name:formatProductName(row.name),category:category==='Objects'?'Objects':'Lighting',price:variants[0]?.price??row.base_price,description:row.description,short:row.short_description,colors,leadTime:row.lead_time,featured:row.featured,isNew:row.is_new,shape:'uploaded',dimensions:row.dimensions||'',material:row.material||'',specifications:stringArray(row.specifications),sku:variants[0]?.sku,variants:variants.map(v=>({id:v.id,sku:v.sku,colorName:v.color_name,colorValue:v.color_value,size:v.size||undefined,price:v.price,enabled:v.enabled})),options:Array.isArray(row.configuration_options)?row.configuration_options as ConfigOption[]:[],configLayers,experience,media,careInstructions:row.care_instructions||'',warranty:row.warranty||'',shippingInfo:row.shipping_info||'',seoTitle:row.seo_title||'',seoDescription:row.seo_description||'',status:row.status};
}

export function catalogIsConfigured(){return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY))}

async function loadCatalogProducts():Promise<Product[]>{
  const db=getCatalogDb();if(!db)return fallbackProducts;
  const{data,error}=await withCatalogTimeout(db.from('products').select(productSelect).eq('status','published').order('created_at',{ascending:false}));
  if(error){console.warn('Catalog query unavailable; using the configured fallback.',error.message);return fallbackProducts}
  return(data as unknown as DbProduct[]).map(mapCatalogProduct);
}

export async function getCatalogProducts():Promise<Product[]>{
  try{return await loadCatalogProducts()}
  catch(error){
    console.warn('Catalog query unavailable; using the configured fallback.',error instanceof Error?error.message:'Unknown error');
    return fallbackProducts;
  }
}

export async function getCatalogProductBySlug(slug:string){
  const db=getCatalogDb();if(!db)return fallbackProducts.find(product=>product.slug===slug);
  try{
    const{data,error}=await withCatalogTimeout(db.from('products').select(productSelect).eq('slug',slug).eq('status','published').maybeSingle());
    if(error)throw error;if(!data)return undefined;return mapCatalogProduct(data as unknown as DbProduct);
  }catch(error){
    console.warn('Product catalog query unavailable.',error instanceof Error?error.message:'Unknown error');
    throw new CatalogUnavailableError();
  }
}

export async function getCatalogProductById(id:string){
  const db=getCatalogDb();if(!db)return fallbackProducts.find(product=>product.id===id);
  try{
    const{data,error}=await withCatalogTimeout(db.from('products').select(productSelect).eq('id',id).eq('status','published').maybeSingle());
    if(error)throw error;if(!data)return undefined;return mapCatalogProduct(data as unknown as DbProduct);
  }catch(error){
    console.warn('Product catalog query unavailable.',error instanceof Error?error.message:'Unknown error');
    throw new CatalogUnavailableError();
  }
}
