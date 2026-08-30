'use client';

import { useState } from 'react';

export function DuplicateProductButton({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function duplicate() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/products/${id}/duplicate`, { method: 'POST' });
      const data = await response.json() as { id?: string; error?: string };
      if (!response.ok || !data.id) throw new Error(data.error || 'Product could not be duplicated.');
      window.location.assign(`/admin/products/${data.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Product could not be duplicated.');
      setBusy(false);
    }
  }

  return <div className="admin-duplicate-control">
    <button className="admin-secondary" type="button" onClick={duplicate} disabled={busy}>
      {busy ? 'Duplicating…' : 'Duplicate'}
    </button>
    {error && <p className="admin-action-error" role="alert">{error}</p>}
  </div>;
}
