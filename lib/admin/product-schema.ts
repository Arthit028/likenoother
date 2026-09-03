import { z } from 'zod';

const choiceSchema = z.object({
  name: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(80),
  surcharge: z.number().int().min(0).optional(),
  colorValue: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

const optionSchema = z.object({
  key: z.string().trim().regex(/^[a-z0-9-]+$/).max(60),
  label: z.string().trim().min(1).max(80),
  kind: z.enum(['select', 'color']).default('select'),
  choices: z.array(choiceSchema).min(1).max(20),
});

export const productVariantSchema = z.object({
  id: z.string().uuid().optional(),
  sku: z.string().trim().min(2).max(80),
  colorName: z.string().trim().min(1).max(80),
  colorValue: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  size: z.string().trim().max(80).optional().default('Standard'),
  price: z.number().int().min(0).max(10_000_000),
  enabled: z.boolean().default(true),
});

export const productMediaSchema = z.object({
  id: z.string().uuid().optional(),
  variantId: z.string().uuid().optional(),
  storagePath: z.string().trim().min(3).max(500),
  altText: z.string().trim().min(3).max(240),
  position: z.number().int().min(0).max(100),
  role: z.enum(['hero', 'front', 'side', 'detail', 'lifestyle', 'packaging', 'idea']),
});

export const productConfigLayerSchema = z.object({
  id: z.string().uuid().optional(),
  optionKey: z.string().trim().regex(/^[a-z0-9-]+$/).max(60),
  choiceValue: z.string().trim().min(1).max(80),
  storagePath: z.string().trim().min(3).max(500),
  altText: z.string().trim().min(3).max(240),
  layerOrder: z.number().int().min(0).max(100),
  canvasWidth: z.number().int().min(1).max(10000).default(1600),
  canvasHeight: z.number().int().min(1).max(10000).default(1600),
});

export const productInputSchema = z.object({
  id: z.string().trim().regex(/^[a-z0-9-]+$/).max(80).optional(),
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160),
  category: z.enum(['Lighting', 'Objects']),
  shortDescription: z.string().trim().min(8).max(240),
  description: z.string().trim().min(20).max(5000),
  basePrice: z.number().int().min(0).max(10_000_000),
  leadTime: z.string().trim().min(5).max(120),
  dimensions: z.string().trim().max(300).default(''),
  material: z.string().trim().max(500).default(''),
  specifications: z.array(z.string().trim().min(1).max(240)).max(30).default([]),
  careInstructions: z.string().trim().max(2000).default(''),
  warranty: z.string().trim().max(2000).default(''),
  shippingInfo: z.string().trim().max(2000).default(''),
  designer: z.string().trim().max(160).default('Likenoother Studio'),
  storyConcept: z.string().trim().max(500).default(''),
  process: z.array(z.string().trim().min(1).max(160)).max(20).default([]),
  modularParts: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  options: z.array(optionSchema).max(12).default([]),
  configLayers: z.array(productConfigLayerSchema).max(100).default([]),
  variants: z.array(productVariantSchema).min(1).max(100),
  media: z.array(productMediaSchema).max(40).default([]),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  featured: z.boolean().default(false),
  isNew: z.boolean().default(false),
  seoTitle: z.string().trim().max(160).default(''),
  seoDescription: z.string().trim().max(320).default(''),
}).superRefine((product, context) => {
  const variantIds = new Set<string>();
  const skus = new Set<string>();
  product.variants.forEach((variant,index)=>{
    if(variant.id && variantIds.has(variant.id)) context.addIssue({code:'custom',path:['variants',index,'id'],message:'Duplicate variant ID.'});
    if(variant.id)variantIds.add(variant.id);
    const sku=variant.sku.toUpperCase();
    if(skus.has(sku))context.addIssue({code:'custom',path:['variants',index,'sku'],message:'Each variant needs a unique SKU.'});
    skus.add(sku);
  });
  const mediaIds = new Set<string>();
  product.media.forEach((media,index)=>{
    if(media.variantId&&!variantIds.has(media.variantId))context.addIssue({code:'custom',path:['media',index,'variantId'],message:'Choose a colour belonging to this product.'});
    const key=media.id||media.storagePath;
    if(mediaIds.has(key))context.addIssue({code:'custom',path:['media',index],message:'Duplicate photo record.'});
    mediaIds.add(key);
  });
  const seen = new Set<string>();
  product.configLayers.forEach((layer, index) => {
    const option = product.options.find(candidate => candidate.key === layer.optionKey);
    if (!option) {
      context.addIssue({ code: 'custom', path: ['configLayers', index, 'optionKey'], message: 'Must match a configured option.' });
      return;
    }
    if (!option.choices.some(choice => choice.value === layer.choiceValue)) {
      context.addIssue({ code: 'custom', path: ['configLayers', index, 'choiceValue'], message: 'Must match a choice in that option.' });
    }
    const key = `${layer.optionKey}::${layer.choiceValue}`;
    if (seen.has(key)) context.addIssue({ code: 'custom', path: ['configLayers', index], message: 'Only one layer is allowed for each option choice.' });
    seen.add(key);
  });
});

export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductVariantInput = z.infer<typeof productVariantSchema>;
export type ProductMediaInput = z.infer<typeof productMediaSchema>;
export type ProductConfigLayerInput = z.infer<typeof productConfigLayerSchema>;

export function productIdFromSlug(slug:string){return slug.replace(/[^a-z0-9-]/g,'').slice(0,80)}

export function getPublishIssues(product: Pick<ProductInput, 'variants' | 'media'>): string[] {
  const issues: string[] = [];
  if (!product.variants.some(variant => variant.enabled)) issues.push('Enable at least one variant.');
  if (!product.media.some(item => item.role === 'hero')) issues.push('Add a photo and set its role to Hero.');
  return issues;
}
