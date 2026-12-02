import Head from 'next/head';
import { useRouter } from 'next/router';
import { useState } from 'react';
import AdminShell from '../../components/AdminShell';
import { listOrders } from '../../lib/admin-data';
import { ORDER_STATUSES, ORDER_STATUS_LABELS } from '../../lib/statuses';
import { withAdminPage } from '../../lib/firebase/session';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'awaiting-payment', label: 'Awaiting payment' },
  { key: 'paid', label: 'Paid' },
  { key: 'cancelled', label: 'Cancelled' },
];

const money = (n) => '$' + Number(n || 0).toLocaleString('en-US');

function when(iso) {
  if (!iso) return 'just now';
  return new Date(iso).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function Row({ order, onStatus, busy }) {
  const [open, setOpen] = useState(false);

  return (
    <article className={`gadmin-row is-order-${order.status}`}>
      <button type="button" className="gadmin-row-head" onClick={() => setOpen((o) => !o)}>
        <span className={`gadmin-dot is-order-${order.status}`} aria-hidden="true" />
        <span className="gadmin-row-name">
          {order.company || order.signatory || 'Unnamed sponsor'}
          <em>{order.email}</em>
        </span>
        <span className="gadmin-amount">{money(order.total)}</span>
        <span className="gadmin-tag">{ORDER_STATUS_LABELS[order.status] || order.status}</span>
        <span className="gadmin-row-when">{when(order.createdAt)}</span>
        <span className={`gadmin-chev ${open ? 'is-open' : ''}`} aria-hidden="true">
          ▾
        </span>
      </button>

      {open && (
        <div className="gadmin-row-body">
          {order.items.length > 0 && (
            <table className="gadmin-items">
              <tbody>
                {order.items.map((l, i) => (
                  <tr key={i}>
                    <td>
                      {l.qty > 1 && <span className="gadmin-qty">{l.qty} ×</span>} {l.name}
                    </td>
                    <td className="gadmin-items-amt">{money(l.total)}</td>
                  </tr>
                ))}
                <tr className="gadmin-items-total">
                  <td>Total</td>
                  <td className="gadmin-items-amt">{money(order.total)}</td>
                </tr>
              </tbody>
            </table>
          )}

          <dl className="gadmin-dl">
            {[
              ['Company / Brand', order.company],
              ['Authorised signatory', order.signatory],
              ['Email', order.email],
              ['Phone', order.phone],
              ['Signed', order.signature],
              ['Signed on', order.signedOn],
              ['Confirmed by', order.handledBy],
            ]
              .filter(([, v]) => v)
              .map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>

          <p className="gadmin-consents">
            Square's hosted checkout reports nothing back here, so this status is set by hand —
            confirm against Square before treating it as paid.
          </p>

          <div className="gadmin-actions">
            <a className="gadmin-btn gadmin-btn-ghost gadmin-btn-sm" href={`mailto:${order.email}`}>
              Email sponsor
            </a>
            {ORDER_STATUSES.filter((s) => s !== order.status).map((s) => (
              <button
                key={s}
                type="button"
                className={`gadmin-btn gadmin-btn-sm ${s === 'paid' ? 'gadmin-btn-gold' : 'gadmin-btn-ghost'}`}
                onClick={() => onStatus(order.id, s)}
                disabled={busy}
              >
                Mark {ORDER_STATUS_LABELS[s].toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

export default function AdminOrders({ admin, items, counts, totals, configured, truncated, filters }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onStatus(id, status) {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      if (res.status === 401) return router.replace('/admin/login?next=/admin/orders');
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'That did not work.');
      await router.replace(router.asPath, undefined, { scroll: false });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const setFilter = (value) => {
    const query = value === 'all' ? {} : { status: value };
    router.replace({ pathname: '/admin/orders', query }, undefined, { scroll: false });
  };

  return (
    <AdminShell admin={admin} title="Orders">
      <Head>
        <title>Orders — GEMS Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      {!configured && (
        <div className="gadmin-alert">
          Firestore is not reachable from this deployment, so orders cannot be listed. Check the{' '}
          <code>FIREBASE_*</code> values in your environment.
        </div>
      )}

      <div className="gadmin-stats">
        <div className="gadmin-stat">
          <span className="gadmin-stat-num">{money(totals['awaiting-payment'])}</span>
          <span className="gadmin-stat-label">Awaiting payment</span>
        </div>
        <div className="gadmin-stat">
          <span className="gadmin-stat-num">{money(totals.paid)}</span>
          <span className="gadmin-stat-label">Confirmed paid</span>
        </div>
        <div className="gadmin-stat">
          <span className="gadmin-stat-num">{counts.all || 0}</span>
          <span className="gadmin-stat-label">Orders</span>
        </div>
        <div className="gadmin-stat">
          <span className="gadmin-stat-num">{money(totals.all)}</span>
          <span className="gadmin-stat-label">Committed in total</span>
        </div>
      </div>

      <div className="gadmin-filters">
        <div className="gadmin-tabs">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`gadmin-tab ${filters.status === t.key ? 'is-active' : ''}`}
              onClick={() => setFilter(t.key)}
            >
              {t.label}
              {counts[t.key] ? ` (${counts[t.key]})` : ''}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="gadmin-error">{error}</div>}

      {items.length === 0 ? (
        <p className="gadmin-empty">
          {counts.all ? 'No orders match this filter.' : 'No sponsorship orders yet.'}
        </p>
      ) : (
        <div className={`gadmin-list ${busy ? 'is-busy' : ''}`}>
          {items.map((o) => (
            <Row key={o.id} order={o} onStatus={onStatus} busy={busy} />
          ))}
        </div>
      )}

      {truncated && (
        <p className="gadmin-note">Showing the most recent 500 orders.</p>
      )}
    </AdminShell>
  );
}

export const getServerSideProps = withAdminPage(async (ctx) => {
  const filters = { status: typeof ctx.query.status === 'string' ? ctx.query.status : 'all' };
  const { items, counts, totals, configured, truncated = false } = await listOrders(filters).catch(
    (e) => {
      console.error('Orders load failed:', e);
      return { items: [], counts: {}, totals: {}, configured: false };
    }
  );
  return { props: { items, counts, totals, configured, truncated, filters } };
});
