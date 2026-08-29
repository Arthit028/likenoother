import test from 'node:test';
import assert from 'node:assert/strict';
import { productInputSchema } from '../lib/admin/product-schema.ts';
import { getConfiguredPrice, type Product } from '../lib/catalog.ts';

const validProduct = {
  name: 'Arc Table Lamp',
  slug: 'arc-table-lamp',
  category: 'Lighting' as const,
  shortDescription: 'A compact, printed table light.',
  description: 'A compact sculptural table light, printed and finished to order in Bangkok.',
  basePrice: 6400,
  leadTime: 'Ships in 10–14 days',
  variants: [
    { sku: 'ARC-RED-STD', colorName: 'Signal Red', colorValue: '#B21F35', size: 'Standard', price: 6800, enabled: true },
  ],
  media: [
    { storagePath: 'arc-table-lamp/hero.webp', altText: 'Arc table lamp in Signal Red', position: 0, role: 'hero' as const },
  ],
};

test('admin product validation accepts a complete draft', () => {
  const parsed = productInputSchema.parse(validProduct);
  assert.equal(parsed.status, 'draft');
  assert.equal(parsed.variants[0].sku, 'ARC-RED-STD');
});

test('admin product validation rejects unsafe slugs, prices, and colour values', () => {
  assert.equal(productInputSchema.safeParse({ ...validProduct, slug: 'Arc Lamp' }).success, false);
  assert.equal(productInputSchema.safeParse({ ...validProduct, basePrice: -1 }).success, false);
  assert.equal(productInputSchema.safeParse({ ...validProduct, variants: [{ ...validProduct.variants[0], colorValue: 'red' }] }).success, false);
});

test('catalog pricing uses the selected enabled database variant', () => {
  const product = {
    id: 'arc', slug: 'arc', name: 'Arc', category: 'Lighting', description: 'Arc', price: 6400,
    leadTime: 'Ships in 10–14 days', colors: [{ name: 'Signal Red', value: '#B21F35' }],
    imageClass: 'product-art-1', variants: [
      { id: 'red', sku: 'ARC-RED', colorName: 'Signal Red', colorValue: '#B21F35', size: 'Standard', price: 6800, enabled: true },
      { id: 'blue', sku: 'ARC-BLUE', colorName: 'Deep Blue', colorValue: '#07566D', size: 'Standard', price: 7000, enabled: false },
    ],
  } satisfies Product;
  assert.equal(getConfiguredPrice(product, {}, 'Signal Red'), 6800);
  assert.equal(getConfiguredPrice(product, {}, 'Deep Blue'), 6400);
});
