import type { ProductInput, ProductMediaInput } from './product-schema';

export function withVariantIds(product: ProductInput): ProductInput {
  return {...product, variants:product.variants.map(variant=>({...variant,id:variant.id||crypto.randomUUID()}))};
}

export function copyVariantMedia(product: ProductInput) {
  const ids = new Map(product.variants.filter(v=>v.id).map(v=>[v.id!,crypto.randomUUID()]));
  return {
    variants:product.variants.map(v=>({...v,id:v.id?ids.get(v.id)!:crypto.randomUUID()})),
    media:product.media.map(m=>({...m,id:undefined,variantId:m.variantId?ids.get(m.variantId):undefined})),
  };
}

// The first image in each colour/shared group is its hero; order stays explicit.
export function orderVariantMedia<T extends ProductMediaInput>(media:T[]):T[] {
  const seen = new Set<string>();
  return media.map((item,position)=>{
    if(item.role==='idea')return {...item,position,role:'idea'};
    const group=item.variantId||'shared',first=!seen.has(group);seen.add(group);
    return {...item,position,role:first?'hero':item.role==='hero'?'detail':item.role};
  });
}
