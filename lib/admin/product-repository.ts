import { withVariantIds, copyVariantMedia, orderVariantMedia } from './variant-media';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getPublishIssues, productIdFromSlug, productInputSchema, type ProductInput } from '@/lib/admin/product-schema';

type CategoryRow={id:string;name:string};
type VariantRow={id:string;sku:string;color_name:string;color_value:string;size:string|null;price:number;enabled:boolean;updated_at:string};
type MediaRow={id:string;variant_id:string|null;storage_path:string;alt_text:string;position:number;role:ProductInput['media'][number]['role']};
type ConfigLayerRow={id:string;option_key:string;choice_value:string;storage_path:string;alt_text:string;layer_order:number;canvas_width:number;canvas_height:number};
type AdminProductRow={
  id:string;slug:string;name:string;short_description:string;description:string;base_price:number;lead_time:string;dimensions:string|null;material:string|null;
  specifications:unknown;care_instructions:string|null;warranty:string|null;shipping_info:string|null;designer:string|null;experience:unknown;configuration_options:unknown;
  status:ProductInput['status'];featured:boolean;is_new:boolean;seo_title:string|null;seo_description:string|null;
  categories:CategoryRow|CategoryRow[]|null;product_variants:VariantRow[]|null;product_media:MediaRow[]|null;product_config_layers:ConfigLayerRow[]|null;
};

const select='id,slug,name,short_description,description,base_price,lead_time,dimensions,material,specifications,care_instructions,warranty,shipping_info,designer,experience,configuration_options,status,featured,is_new,seo_title,seo_description,categories(id,name),product_variants(id,sku,color_name,color_value,size,price,enabled,updated_at),product_media(id,variant_id,storage_path,alt_text,position,role),product_config_layers(id,option_key,choice_value,storage_path,alt_text,layer_order,canvas_width,canvas_height)';
const stringArray=(value:unknown)=>Array.isArray(value)?value.filter((item):item is string=>typeof item==='string'):[];
const record=(value:unknown)=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};

export function mapAdminProduct(row:AdminProductRow):ProductInput{
  const category=Array.isArray(row.categories)?row.categories[0]?.name:row.categories?.name;
  const experience=record(row.experience);
  return{id:row.id,name:row.name,slug:row.slug,category:category==='Objects'?'Objects':'Lighting',shortDescription:row.short_description,description:row.description,basePrice:row.base_price,leadTime:row.lead_time,dimensions:row.dimensions||'',material:row.material||'',specifications:stringArray(row.specifications),careInstructions:row.care_instructions||'',warranty:row.warranty||'',shippingInfo:row.shipping_info||'',designer:row.designer||'Likenoother Studio',storyConcept:typeof experience.concept==='string'?experience.concept:'',process:stringArray(experience.process),modularParts:stringArray(experience.modular),options:Array.isArray(row.configuration_options)?row.configuration_options as ProductInput['options']:[],configLayers:(row.product_config_layers||[]).sort((a,b)=>a.layer_order-b.layer_order).map(layer=>({id:layer.id,optionKey:layer.option_key,choiceValue:layer.choice_value,storagePath:layer.storage_path,altText:layer.alt_text,layerOrder:layer.layer_order,canvasWidth:layer.canvas_width,canvasHeight:layer.canvas_height})),variants:[...(row.product_variants||[])].sort((a,b)=>a.updated_at.localeCompare(b.updated_at)).map(v=>({id:v.id,sku:v.sku,colorName:v.color_name,colorValue:v.color_value,size:v.size||'Standard',price:v.price,enabled:v.enabled})),media:(row.product_media||[]).sort((a,b)=>a.position-b.position).map(m=>({id:m.id,variantId:m.variant_id||undefined,storagePath:m.storage_path,altText:m.alt_text,position:m.position,role:m.role})),status:row.status,featured:row.featured,isNew:row.is_new,seoTitle:row.seo_title||'',seoDescription:row.seo_description||''};
}

export async function listAdminProducts(db:SupabaseClient){
  const{data,error}=await db.from('products').select('id,slug,name,status,base_price,lead_time,featured,is_new,updated_at,categories(name),product_variants(id),product_media(id,storage_path,alt_text,position,role)').order('updated_at',{ascending:false});
  if(error)throw error;return data||[];
}

export async function getAdminProduct(db:SupabaseClient,id:string){
  const{data,error}=await db.from('products').select(select).eq('id',id).maybeSingle();
  if(error)throw error;return data?mapAdminProduct(data as unknown as AdminProductRow):null;
}

async function categoryId(db:SupabaseClient,category:ProductInput['category']){
  const{data,error}=await db.from('categories').select('id').eq('slug',category.toLowerCase()).single();
  if(error)throw error;return data.id as string;
}

export async function saveAdminProduct(db:SupabaseClient,input:ProductInput,userId:string){
  input=productInputSchema.parse(withVariantIds(input));
  input={...input,media:orderVariantMedia(input.media)};
  const id=input.id||productIdFromSlug(input.slug),category_id=await categoryId(db,input.category);
  // Check ownership before any mutation; new client-generated IDs must not move existing rows.
  for(const [table,rows] of [['product_variants',input.variants],['product_media',input.media],['product_config_layers',input.configLayers]] as const){
    const ids=rows.flatMap(row=>row.id?[row.id]:[]);
    if(!ids.length)continue;
    const{data,error}=await db.from(table).select('id,product_id').in('id',ids);
    if(error)throw error;
    if(data?.some(row=>row.product_id!==id))throw new Error('A variant or photo belongs to another product. Reload before saving.');
  }
  const {data:skuRows,error:skuError}=await db.from('product_variants').select('id,product_id,sku').in('sku',input.variants.map(v=>v.sku));
  if(skuError)throw skuError;
  if(skuRows?.some(row=>input.variants.some(v=>v.sku===row.sku&&v.id!==row.id)))throw new Error('A SKU is already used by another variant. Use a unique SKU.');
  const {data:slugRow,error:slugError}=await db.from('products').select('id').eq('slug',input.slug).maybeSingle();
  if(slugError)throw slugError;
  if(slugRow&&(!input.id||slugRow.id!==id))throw new Error('A product already uses this slug.');
  const {data:idRow,error:idError}=await db.from('products').select('id').eq('id',id).maybeSingle();
  if(idError)throw idError;
  if(idRow&&!input.id)throw new Error('A product already uses this ID. Choose a different slug.');
  const product={id,slug:input.slug,name:input.name,category_id,short_description:input.shortDescription,description:input.description,base_price:input.basePrice,lead_time:input.leadTime,dimensions:input.dimensions||null,material:input.material||null,specifications:input.specifications,care_instructions:input.careInstructions||null,warranty:input.warranty||null,shipping_info:input.shippingInfo||null,designer:input.designer||null,experience:{concept:input.storyConcept,process:input.process,modular:input.modularParts},configuration_options:input.options,status:input.status,featured:input.featured,is_new:input.isNew,seo_title:input.seoTitle||null,seo_description:input.seoDescription||null,updated_by:userId,updated_at:new Date().toISOString()};
  const{error}=await db.from('products').upsert(product,{onConflict:'id'});if(error)throw error;
  const{data:existingVariants,error:variantReadError}=await db.from('product_variants').select('id').eq('product_id',id);if(variantReadError)throw variantReadError;
  const existingVariantIds=new Set((existingVariants||[]).map(variant=>variant.id as string));
  const incomingVariantIds=new Set(input.variants.flatMap(variant=>variant.id&&existingVariantIds.has(variant.id)?[variant.id]:[]));
  const removedVariantIds=(existingVariants||[]).map(variant=>variant.id as string).filter(variantId=>!incomingVariantIds.has(variantId));
  if(removedVariantIds.length){const{error:mediaUnlink}=await db.from('product_media').update({variant_id:null}).in('variant_id',removedVariantIds);if(mediaUnlink)throw mediaUnlink;const{error:variantDelete}=await db.from('product_variants').delete().in('id',removedVariantIds);if(variantDelete)throw variantDelete}
  // Store the editor order in the existing timestamp column; relation rows otherwise have no stable order.
  const orderBase=Date.now();
  const variantsToUpsert=input.variants.map((v,index)=>({id:v.id,product_id:id,sku:v.sku,color_name:v.colorName,color_value:v.colorValue,size:v.size||null,price:v.price,enabled:v.enabled,updated_at:new Date(orderBase+index).toISOString()}));
  const newVariants=variantsToUpsert.filter(v=>!existingVariantIds.has(v.id!));
  const retainedVariants=variantsToUpsert.filter(v=>existingVariantIds.has(v.id!));
  if(newVariants.length){const{error}=await db.from('product_variants').insert(newVariants);if(error)throw error}
  if(retainedVariants.length){const{error}=await db.from('product_variants').upsert(retainedVariants,{onConflict:'id'});if(error)throw error}
  const{data:existingMedia,error:mediaReadError}=await db.from('product_media').select('id').eq('product_id',id);if(mediaReadError)throw mediaReadError;
  const keptIds=new Set(input.media.flatMap(m=>m.id?[m.id]:[]));
  const removedIds=(existingMedia||[]).map(m=>m.id as string).filter(mediaId=>!keptIds.has(mediaId));
  if(removedIds.length){const{error:mediaDelete}=await db.from('product_media').delete().in('id',removedIds);if(mediaDelete)throw mediaDelete}
  const validVariantIds=new Set(input.variants.flatMap(variant=>variant.id?[variant.id]:[]));
  const existing=input.media.filter(m=>m.id).map(m=>({id:m.id,product_id:id,variant_id:m.variantId&&validVariantIds.has(m.variantId)?m.variantId:null,storage_path:m.storagePath,alt_text:m.altText,position:m.position,role:m.role}));
  if(existing.length){const{error:mediaUpdate}=await db.from('product_media').upsert(existing,{onConflict:'id'});if(mediaUpdate)throw mediaUpdate}
  const added=input.media.filter(m=>!m.id).map(m=>({product_id:id,variant_id:m.variantId&&validVariantIds.has(m.variantId)?m.variantId:null,storage_path:m.storagePath,alt_text:m.altText,position:m.position,role:m.role}));
  if(added.length){const{error:mediaInsert}=await db.from('product_media').insert(added);if(mediaInsert)throw mediaInsert}
  const{data:existingLayers,error:layerReadError}=await db.from('product_config_layers').select('id').eq('product_id',id);if(layerReadError)throw layerReadError;
  const keptLayerIds=new Set(input.configLayers.flatMap(layer=>layer.id?[layer.id]:[]));
  const removedLayerIds=(existingLayers||[]).map(layer=>layer.id as string).filter(layerId=>!keptLayerIds.has(layerId));
  if(removedLayerIds.length){const{error:layerDelete}=await db.from('product_config_layers').delete().in('id',removedLayerIds);if(layerDelete)throw layerDelete}
  const existingLayersToUpdate=input.configLayers.filter(layer=>layer.id).map(layer=>({id:layer.id,product_id:id,option_key:layer.optionKey,choice_value:layer.choiceValue,storage_path:layer.storagePath,alt_text:layer.altText,layer_order:layer.layerOrder,canvas_width:layer.canvasWidth,canvas_height:layer.canvasHeight,updated_at:new Date().toISOString()}));
  if(existingLayersToUpdate.length){const{error:layerUpdate}=await db.from('product_config_layers').upsert(existingLayersToUpdate,{onConflict:'id'});if(layerUpdate)throw layerUpdate}
  const newLayers=input.configLayers.filter(layer=>!layer.id).map(layer=>({product_id:id,option_key:layer.optionKey,choice_value:layer.choiceValue,storage_path:layer.storagePath,alt_text:layer.altText,layer_order:layer.layerOrder,canvas_width:layer.canvasWidth,canvas_height:layer.canvasHeight}));
  if(newLayers.length){const{error:layerInsert}=await db.from('product_config_layers').insert(newLayers);if(layerInsert)throw layerInsert}
  await db.from('product_audit_log').insert({product_id:id,actor_id:userId,action:input.id?'update':'create',details:{slug:input.slug,status:input.status}});
  return id;
}

export async function setProductStatus(db:SupabaseClient,id:string,status:'draft'|'published'|'archived',userId:string){
  if(status==='published'){
    const product=await getAdminProduct(db,id);if(!product)throw new Error('Product not found.');
    const issues=getPublishIssues(product);if(issues.length)throw new Error(issues.join(' '));
  }
  const values:Record<string,unknown>={status,updated_by:userId,updated_at:new Date().toISOString()};
  if(status==='published'){values.published_at=new Date().toISOString();values.published_by=userId}
  const{error}=await db.from('products').update(values).eq('id',id);if(error)throw error;
  await db.from('product_audit_log').insert({product_id:id,actor_id:userId,action:status==='archived'?'archive':status==='published'?'publish':'unpublish',details:{status}});
}

export async function duplicateProduct(db:SupabaseClient,id:string,userId:string){
  const source=await getAdminProduct(db,id);if(!source)throw new Error('Product not found.');
  const suffix=Date.now().toString().slice(-6),slug=`${source.slug}-copy-${suffix}`;
  const {variants:copyVariants,media:copyMedia}=copyVariantMedia(source);
  const copy:ProductInput={...source,id:productIdFromSlug(slug),slug,name:`${source.name} Copy`,status:'draft',featured:false,isNew:false,variants:copyVariants.map(v=>({...v,sku:`${v.sku}-COPY-${suffix}`})),media:copyMedia,configLayers:source.configLayers.map(layer=>({...layer,id:undefined}))};
  await saveAdminProduct(db,copy,userId);
  await db.from('product_audit_log').insert({product_id:copy.id,actor_id:userId,action:'duplicate',details:{source_id:id}});
  return copy.id!;
}
