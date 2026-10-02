import { formatColorName, getConfiguredPrice, type Product } from './catalog';
import { primaryColorOption, resolveVariant, variantGallery } from './product-variants';
import { z } from 'zod';

export type CheckoutItem = { productId:string; variantId?:string; color:string; quantity:number; options?:Record<string,string> };

/** Enable Stripe's native promotion-code field on the hosted checkout page. */
export const stripeCheckoutOptions = { allow_promotion_codes: true } as const;

/** Return a safe Stripe Checkout total for persisting the final paid amount. */
export function stripeSessionAmount(amount: unknown): number | undefined {
  return typeof amount === 'number' && Number.isSafeInteger(amount) && amount >= 0 ? amount : undefined;
}

export const checkoutRequestSchema = z.object({
  items:z.array(z.object({
    productId:z.string().min(1),
    variantId:z.string().uuid().optional(),
    color:z.string(),
    quantity:z.number().int().min(1).max(10),
    options:z.record(z.string(),z.string()).optional(),
  })).min(1).max(20),
  note:z.string().trim().max(500).optional().default(''),
});

export function validateCheckoutItem(p:Product,item:CheckoutItem){
  if(p.status!=='published')throw new Error('A product in your bag is no longer available.');
  const variant=resolveVariant(p,item);
  if(!variant?.id)throw new Error(`The selected ${p.name} variant is unavailable. Please choose it again.`);
  const color={name:formatColorName(variant.colorName),value:variant.colorValue};
  const options=item.options||{},primary=primaryColorOption(p);
  if(Object.keys(options).some(key=>!p.options?.some(option=>option.key===key)))throw new Error('An option in your bag is no longer available. Please add the product again.');
  for(const option of p.options||[]){
    const choice=option.choices.find(choice=>choice.value===options[option.key]);
    if(option===primary){
      const matching=option.choices.find(choice=>choice.name===variant.colorName||formatColorName(choice.name)===variant.colorName);
      if(!matching && options[option.key]===undefined)continue;
      if(!matching||matching.value!==options[option.key])throw new Error('Your colour options have changed. Please add the product again.');
    }else if(!choice)throw new Error(`The selected ${option.label.toLowerCase()} is unavailable.`);
  }
  if(!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>10)throw new Error('Choose between 1 and 10 items.');
  return {item,p,color,variant,options,unitAmount:stripeAmountTHB(getConfiguredPrice(p,options,color.name,variant.id))};
}

export function checkoutImageUrl(product:Product,variantId:string,origin:string):string|undefined{
  const gallery=variantGallery(product.media,variantId);
  const image=gallery.find(item=>item.role==='hero')||gallery[0];
  if(!image?.url)return undefined;
  try{
    const url=new URL(image.url,origin);
    return url.protocol==='https:'||url.protocol==='http:'?url.toString():undefined;
  }catch{return undefined}
}

export function isPaidStoreCheckout(session:{status:string|null;payment_status:string;metadata?:Record<string,string>|null}){
  return session.status==='complete'&&session.payment_status==='paid'&&session.metadata?.store==='likenother';
}

/** Stripe Checkout expects THB amounts in satang (the currency's two-decimal minor unit). */
export function stripeAmountTHB(baht: number): number {
  if (!Number.isFinite(baht) || baht < 0) throw new Error('Invalid THB amount.');
  return Math.round(baht * 100);
}
