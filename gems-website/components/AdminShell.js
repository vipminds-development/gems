import Link from 'next/link';
import { useRouter } from 'next/router';
import { useState } from 'react';

// The frame every admin screen sits in. As the console grows — orders from the
// invitation app, partners, events — new sections go in NAV and get their own
// page under pages/admin/.
const NAV = [
  { href: '/admin', label: 'Inbox' },
  { href: '/admin/orders', label: 'Orders' },
  { href: '/admin/selections', label: 'Selections' },
];

export default function AdminShell({ admin, title, children }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    // Clearing the cookie is the whole of signing out — it is the session.
    await fetch('/api/auth/session', { method: 'DELETE' }).catch(() => {});
    router.replace('/admin/login');
  }

  return (
    <div className="gadmin">
      <header className="gadmin-top">
        <div className="gadmin-top-inner">
          <Link href="/admin" className="gadmin-brand">
            <img src="/images/gems-logo.png?v=2" alt="GEMS World Dialogue" />
            <span>Admin</span>
          </Link>

          <nav className="gadmin-nav">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={router.pathname === n.href ? 'is-active' : ''}
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="gadmin-who">
            <span title={admin?.email || ''}>{admin?.email || admin?.name || 'Signed in'}</span>
            <button type="button" onClick={signOut} disabled={signingOut}>
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </div>
      </header>

      <main className="gadmin-main">
        {title && <h1 className="gadmin-title">{title}</h1>}
        {children}
      </main>
    </div>
  );
}
