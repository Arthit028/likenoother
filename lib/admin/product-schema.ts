import { z } from 'zod';

const choiceSchema = z.object({
  name: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(80),
  surcharge: z.number().int().min(0).optional(),
});

const optionSchema = z.object({
  key: z.string().trim().regex(/^[a-z0-9-]+$/).max(60),
  label: z.string().trim().min(1).max(80),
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
  storagePath: z.string().trim().min(3).max(500),
  altText: z.string().trim().min(3).max(240),
  position: z.number().int().min(0).max(100),
  role: z.enum(['hero', 'front', 'side', 'detail', 'lifestyle', 'packaging']),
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
  variants: z.array(productVariantSchema).min(1).max(100),
  media: z.array(productMediaSchema).max(40).default([]),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  featured: z.boolean().default(false),
  isNew: z.boolean().default(false),
  seoTitle: z.string().trim().max(160).default(''),
  seoDescription: z.string().trim().max(320).default(''),
});

export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductVariantInput = z.infer<typeof productVariantSchema>;
export type ProductMediaInput = z.infer<typeof productMediaSchema>;

export function productIdFromSlug(slug:string){return slug.replace(/[^a-z0-9-]/g,'').slice(0,80)}

export function getPublishIssues(product: Pick<ProductInput, 'variants' | 'media'>): string[] {
  const issues: string[] = [];
  if (!product.variants.some(variant => variant.enabled)) issues.push('Enable at least one variant.');
  if (!product.media.some(item => item.role === 'hero')) issues.push('Add a photo and set its role to Hero.');
  return issues;
}
