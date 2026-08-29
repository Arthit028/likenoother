import Link from '@/components/native-link';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/admin/auth';
export const dynamic='force-dynamic';
export default async function AdminLayout({children}:{children:React.ReactNode}){const session=await getAdminSession();if(session.configured&&!session.user)redirect('/account?returnTo=/admin');if(session.configured&&session.profile?.role!=='admin')redirect('/account?error=unauthorized');return <main className="admin-workspace"><aside className="admin-nav"><Link className="admin-nav-brand" href="/admin">LIKENOTHER / ADMIN</Link><nav><Link href="/admin">Overview</Link><Link href="/admin/products">Products</Link><Link href="/admin/team">Team</Link><Link href="/admin#orders">Orders</Link><Link href="/admin#journal">Journal</Link><Link href="/admin#settings">Settings</Link></nav><Link className="admin-store-link" href="/">View storefront ↗</Link></aside><div className="admin-content">{children}</div></main>}

