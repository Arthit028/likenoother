import { formatColorName, type Product, type ProductMedia } from './catalog';

export type VariantSelection = { variantId?: string; color: string };

// An explicit ID is authoritative. Never silently replace a retired variant.
export function resolveVariant(product: Product, selection: VariantSelection) {
  const variants = (product.variants || []).filter(variant => variant.enabled);
  if (selection.variantId) {
    const variant=variants.find(variant => variant.id === selection.variantId);
    return variant?{...variant,colorName:formatColorName(variant.colorName)}:undefined;
  }
  const matches = variants.filter(variant => variant.colorName === selection.color);
  return matches.length === 1 ? {...matches[0],colorName:formatColorName(matches[0].colorName)} : undefined;
}

export function selectionAvailable(product: Product, selection: VariantSelection) {
  if (product.variants) return Boolean(resolveVariant(product, selection));
  return !selection.variantId && product.colors.some(color => color.name === selection.color);
}

/** Idea photography belongs in the story section, not the selectable gallery. */
export function isIdeaMedia(item: Pick<ProductMedia, 'role'|'alt'|'url'|'storagePath'>) {
  if (item.role === 'idea') return true;
  return /(?:^|[\s_/-])(idea|mixboard)(?:[\s_.-]|$)/i.test(`${item.alt} ${item.url} ${item.storagePath || ''}`);
}

export function variantGallery(media: ProductMedia[] = [], variantId?: string) {
  const ordered = [...media].filter(item=>!isIdeaMedia(item)).sort((a, b) => a.position - b.position);
  const selected = variantId ? ordered.filter(item => item.variantId === variantId) : [];
  const shared = ordered.filter(item => !item.variantId);
  // Colour photos come first; shared dimensions/packaging follow. No other colour leaks in.
  return [...selected, ...shared].filter((item, index, all) => all.findIndex(other => other.id === item.id) === index);
}

export function primaryColorOption(product: Product) {
  return product.options?.find(option => option.kind === 'color' && ['main-color', 'colour', 'color'].includes(option.key));
}

export function optionsForColor(product: Product, color: string, current?: Record<string, string>) {
  const options = current ? { ...current } : Object.fromEntries((product.options || []).map(option => [option.key, option.choices[0]?.value || '']));
  const primary = primaryColorOption(product);
  const choice = primary?.choices.find(item => item.name === color);
  if (primary && choice) options[primary.key] = choice.value;
  else if(primary && product.variants) delete options[primary.key];
  return options;
}
