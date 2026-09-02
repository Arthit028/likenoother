import { revalidatePath } from 'next/cache';

/**
 * Catalog reads stay fresh after an admin mutation while public pages remain
 * cached between edits. Invalidating the root layout covers the header/cart
 * catalog as well as every nested storefront page on its next request.
 */
export function revalidateCatalog(slug?:string){
  revalidatePath('/','layout');
  revalidatePath('/sitemap.xml');
  if(slug)revalidatePath(`/products/${slug}`);
}
