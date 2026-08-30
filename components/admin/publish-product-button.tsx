'use client';

import { useState } from 'react';
import { publishSavedProduct } from '@/lib/admin/product-client';

export function PublishProductButton({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function publish() {
    setBusy(true);
    setError('');
    try {
      await publishSavedProduct(id);
      window.location.assign(`/admin/products/${id}?published=1`);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not publish this draft.');
      setBusy(false);
    }
  }
  return <div className="publish-product-control">
    <button type="button" className="admin-primary admin-publish" disabled={busy} onClick={publish}>{busy ? 'Publishing…' : 'Publish'}</button>
    {error && <p className="admin-action-error" role="alert">{error}</p>}
  </div>;
}
