import { productInputSchema, type ProductInput } from './product-schema';

type ProductResponse = { error?: string; id?: string; status?: ProductInput['status']; product?: ProductInput };

async function readResponse(response: Response): Promise<ProductResponse> {
  let data: ProductResponse;
  try { data = await response.json(); }
  catch { throw new Error('The server did not confirm the request. Please try again.'); }
  if (!response.ok) throw new Error(data.error || 'The request failed. Please try again.');
  return data;
}

export async function saveProductDraft(input: ProductInput, request: typeof fetch = fetch) {
  const validation = productInputSchema.safeParse(input);
  if (!validation.success) {
    const issue = validation.error.issues[0];
    const field = issue.path.map(part => typeof part === 'number' ? `#${part + 1}` : String(part).replace(/([A-Z])/g, ' $1')).join(' → ');
    throw new Error(`Draft not saved. Check ${field}: ${issue.message}`);
  }
  const data = await readResponse(await request(input.id ? `/api/admin/products/${input.id}` : '/api/admin/products', {
    method: input.id ? 'PATCH' : 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...validation.data, status: 'draft' }),
  }));
  if (!data.id || !data.product || data.product.id !== data.id || data.product.status !== 'draft') {
    throw new Error('The server did not return the saved draft. Reload Products to check before trying again.');
  }
  return data.product;
}

export async function publishSavedProduct(id: string, published = true, request: typeof fetch = fetch) {
  const data = await readResponse(await request(`/api/admin/products/${id}/publish`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ published }),
  }));
  if (data.id !== id || data.status !== (published ? 'published' : 'draft')) {
    throw new Error('The server did not confirm the publication status. Reload this product to check.');
  }
  return data;
}
