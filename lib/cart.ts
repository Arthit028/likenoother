import { z } from 'zod';
import { getConfiguredPrice, type Product } from './catalog';
import { resolveVariant, selectionAvailable } from './product-variants';

const cartItemSchema=z.object({productId:z.string().min(1),variantId:z.string().optional(),color:z.string(),quantity:z.number().int().min(1).max(10),options:z.record(z.string(),z.string()).optional(),unitPrice:z.number().optional(),sku:z.string().optional()});
export type CartItem=z.infer<typeof cartItemSchema>;
export function cartLineKey(item:Pick<CartItem,'productId'|'variantId'|'color'|'options'>){
  return JSON.stringify([item.productId,item.variantId||item.color,Object.entries(item.options||{}).sort(([a],[b])=>a.localeCompare(b))]);
}
export function readCart(raw:string,catalog:Product[]):CartItem[]{
  try{
    const data:unknown=JSON.parse(raw);if(!Array.isArray(data))return [];
    return data.flatMap(value=>{
      const parsed=cartItemSchema.safeParse(value);if(!parsed.success)return [];
      const item=parsed.data,product=catalog.find(p=>p.id===item.productId);
      const variant=product?resolveVariant(product,item):undefined;
      return [{...item,...(variant?{variantId:variant.id,color:variant.colorName,sku:variant.sku}:{})}];
    });
  }catch{return []}
}
export function cartLinePrice(product:Product|undefined,item:CartItem){
  return product&&selectionAvailable(product,item)?getConfiguredPrice(product,item.options,item.color,item.variantId):0;
}
