import Link from '@/components/native-link';
import { AdminSetup } from '@/components/admin/admin-setup';
import { getAdminSession } from '@/lib/admin/auth';
import { listAdminProducts } from '@/lib/admin/product-repository';
import { PublishProductButton } from '@/components/admin/publish-product-button';
import { DuplicateProductButton } from '@/components/admin/duplicate-product-button';

const filters = ['all', 'draft', 'published', 'archived'] as const;
const labels = { all: 'All products', draft: 'Drafts', published: 'Published', archived: 'Archived' };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const session = await getAdminSession();
  if (!session.configured || !session.db) return <AdminSetup />;
  const { status } = await searchParams;
  const active = filters.find(filter => filter === status) || 'all';
  const products = await listAdminProducts(session.db);
  const visible = products.filter(product => active === 'all' || product.status === active);
  return <section className="admin-products">
    <header><div><p className="eyebrow">Catalog</p><h1>{labels[active]}</h1><p>Saved drafts stay here until you publish them. Open a draft to keep editing, or preview its saved version.</p></div><Link className="admin-primary" href="/admin/products/new">Add product +</Link></header>
    <nav className="admin-product-filters" aria-label="Product status">
      {filters.map(filter => <Link key={filter} href={`/admin/products?status=${filter}`} aria-current={active === filter ? 'page' : undefined}>{labels[filter]} <span>{filter === 'all' ? products.length : products.filter(product => product.status === filter).length}</span></Link>)}
    </nav>
    <div className="admin-list-head"><span>Product</span><span>Image</span><span>Status</span><span>Variants</span><span>Media</span><span>Price</span><span>Actions</span></div>
    {visible.map(product => <article className="admin-product-row admin-product-row-full" key={product.id}>
      <Link className="admin-product-name" href={`/admin/products/${product.id}`}><b>{product.name}</b><small>/{product.slug}</small></Link>
      {(() => {
        const media = Array.isArray(product.product_media) ? product.product_media : [];
        const hero = media.find(item => item.role === 'hero') || media[0];
        return <div className="admin-product-thumb">
          {hero?.id ? <img src={`/api/media/${hero.id}`} alt={hero.alt_text || `${product.name} product image`} loading="lazy" decoding="async" /> : <span>No image</span>}
        </div>;
      })()}
      <small className={`admin-status status-${product.status}`}>{product.status}</small>
      <small>{Array.isArray(product.product_variants) ? product.product_variants.length : 0}</small>
      <small>{Array.isArray(product.product_media) ? product.product_media.length : 0}</small>
      <b>฿{Number(product.base_price).toLocaleString()}</b>
      <div className="admin-row-actions"><Link href={`/admin/products/${product.id}`}>Edit</Link><Link href={`/admin/products/${product.id}/preview`}>Preview</Link><DuplicateProductButton id={product.id} />{product.status === 'draft' && <PublishProductButton id={product.id} />}</div>
    </article>)}
    {!visible.length && <div className="admin-empty-state"><h2>{active === 'all' ? 'No products saved yet' : `No ${labels[active].toLowerCase()} yet`}</h2><p>{active === 'draft' || active === 'all' ? 'Choose Add product, fill in the product details, then Save draft. Wait for the “Draft saved” confirmation before leaving the editor.' : 'Products with this status will appear here.'}</p><Link href="/admin/products/new">Add a product →</Link></div>}
  </section>;
}
