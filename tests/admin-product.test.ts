import test from 'node:test';
import assert from 'node:assert/strict';
import { getPublishIssues, productInputSchema } from '../lib/admin/product-schema.ts';
import { publishSavedProduct, saveProductDraft } from '../lib/admin/product-client.ts';
import { getConfiguredPrice, type Product } from '../lib/catalog.ts';
import { fitImageWithin, optimizedImageFile } from '../lib/image-optimization.ts';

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

test('image policy caps product photos at 2048px without upscaling or cropping', () => {
  assert.deepEqual(fitImageWithin(4096, 2048, 2048), { width: 2048, height: 1024 });
  assert.deepEqual(fitImageWithin(1200, 900, 2048), { width: 1200, height: 900 });
});

test('optimized uploads use WebP names and preserve the original base name', () => {
  assert.deepEqual(optimizedImageFile('Pivot Hero.JPG'), { fileName: 'pivot-hero.webp', contentType: 'image/webp' });
  assert.deepEqual(optimizedImageFile('layer.png'), { fileName: 'layer.webp', contentType: 'image/webp' });
});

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

test('configurable layers must reference existing option choices and stay unique', () => {
  const option = { key: 'main-color', label: 'Main part colour', kind: 'color' as const, choices: [{ name: 'Red', value: 'red', colorValue: '#B21F35' }] };
  const layer = { optionKey: 'main-color', choiceValue: 'red', storagePath: 'arc/layers/red.webp', altText: 'Red main part layer', layerOrder: 0, canvasWidth: 1600, canvasHeight: 1600 };
  assert.equal(productInputSchema.safeParse({ ...validProduct, options: [option], configLayers: [layer] }).success, true);
  assert.equal(productInputSchema.safeParse({ ...validProduct, options: [option], configLayers: [{ ...layer, choiceValue: 'blue' }] }).success, false);
  assert.equal(productInputSchema.safeParse({ ...validProduct, options: [option], configLayers: [layer, layer] }).success, false);
});

test('catalog pricing uses the selected enabled database variant', () => {
  const product = {
    id: 'arc', slug: 'arc', name: 'Arc', category: 'Lighting', description: 'Arc', price: 6400,
    leadTime: 'Ships in 10–14 days', colors: [{ name: 'Signal Red', value: '#B21F35' }],
    short: 'Arc table lamp', shape: 'uploaded', dimensions: '', material: '', specifications: [], variants: [
      { id: 'red', sku: 'ARC-RED', colorName: 'Signal Red', colorValue: '#B21F35', size: 'Standard', price: 6800, enabled: true },
      { id: 'blue', sku: 'ARC-BLUE', colorName: 'Deep Blue', colorValue: '#07566D', size: 'Standard', price: 7000, enabled: false },
    ],
  } satisfies Product;
  assert.equal(getConfiguredPrice(product, {}, 'Signal Red'), 6800);
  assert.equal(getConfiguredPrice(product, {}, 'Deep Blue'), 6400);
});

test('a new draft retains its saved ID and media IDs for editing and publishing', async () => {
  const requests: { url: string; method?: string }[] = [];
  const initial = productInputSchema.parse(validProduct);
  const request: typeof fetch = async (url, options) => {
    requests.push({ url: String(url), method: options?.method });
    const product = JSON.parse(String(options?.body));
    if (String(url).endsWith('/publish')) return Response.json({ id: 'arc-table-lamp', status: 'published' });
    return Response.json({ id: 'arc-table-lamp', product: {
      ...product, id: 'arc-table-lamp', status: 'draft',
      media: [{ ...product.media[0], id: 'ccdc445a-bba1-43d1-b6a7-a3b55c5a757b' }],
    }});
  };
  const saved = await saveProductDraft(initial, request);
  assert.equal(saved.id, 'arc-table-lamp');
  assert.equal(saved.media[0].id, 'ccdc445a-bba1-43d1-b6a7-a3b55c5a757b');
  const updated = await saveProductDraft({ ...saved, name: 'Updated Arc' }, request);
  assert.equal(updated.name, 'Updated Arc');
  await publishSavedProduct(updated.id!, true, request);
  assert.deepEqual(requests, [
    { url: '/api/admin/products', method: 'POST' },
    { url: '/api/admin/products/arc-table-lamp', method: 'PATCH' },
    { url: '/api/admin/products/arc-table-lamp/publish', method: 'POST' },
  ]);
});

test('an incomplete draft surfaces the missing field without making a save request', async () => {
  const initial = productInputSchema.parse(validProduct);
  const request: typeof fetch = async () => { assert.fail('An invalid draft must not be sent'); };
  await assert.rejects(saveProductDraft({ ...initial, shortDescription: '' }, request), /Draft not saved.*short Description/);
  await assert.rejects(saveProductDraft({ ...initial, variants: [{ ...initial.variants[0], sku: '' }] }, request), /variants → #1 → sku/);
});

test('save failures and missing readback never report a confirmed draft', async () => {
  const initial = productInputSchema.parse(validProduct);
  await assert.rejects(saveProductDraft(initial, async () => Response.json({ error: 'Sign in is required.' }, { status: 401 })), /Sign in is required/);
  await assert.rejects(saveProductDraft(initial, async () => Response.json({ id: 'arc-table-lamp' })), /did not return the saved draft/);
  await assert.rejects(saveProductDraft(initial, async () => new Response('<html>Sign in</html>')), /did not confirm/);
});

test('publishing reports missing hero and disabled variants without hiding either requirement', async () => {
  const product = productInputSchema.parse(validProduct);
  assert.deepEqual(getPublishIssues(product), []);
  const issues = getPublishIssues({ media: [], variants: product.variants.map(variant => ({ ...variant, enabled: false })) });
  assert.equal(issues.length, 2);
  assert.match(issues.join(' '), /variant.*Hero/);
  await assert.rejects(publishSavedProduct('arc-table-lamp', true, async () => Response.json({ error: issues.join(' ') }, { status: 400 })), /variant.*Hero/);
  await assert.rejects(publishSavedProduct('arc-table-lamp', true, async () => Response.json({ id: 'arc-table-lamp', status: 'draft' })), /did not confirm/);
});
