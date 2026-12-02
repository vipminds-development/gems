import Head from 'next/head';
import { useRouter } from 'next/router';
import { useState } from 'react';
import AdminShell from '../../components/AdminShell';
import { listSelections } from '../../lib/admin-data';
import { SELECTION_STATUSES, SELECTION_STATUS_LABELS } from '../../lib/statuses';
import { withAdminPage } from '../../lib/firebase/session';
import { PROJECTS, plural } from '../../lib/sdg-projects';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'replied', label: 'Replied' },
  { key: 'archived', label: 'Archived' },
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

function Row({ sel, onStatus, busy }) {
  const [open, setOpen] = useState(false);

  return (
    <article className={`gadmin-row is-sel-${sel.status}`}>
      <button type="button" className="gadmin-row-head" onClick={() => setOpen((o) => !o)}>
        <span className={`gadmin-dot is-${sel.status}`} aria-hidden="true" />
        <span className="gadmin-row-name">
          {sel.name || 'Unnamed visitor'}
          <em>{sel.email}</em>
        </span>
        <span className="gadmin-amount">{money(sel.total)}</span>
        <span className="gadmin-tag">{SELECTION_STATUS_LABELS[sel.status] || sel.status}</span>
        <span className="gadmin-row-when">{when(sel.createdAt)}</span>
        <span className={`gadmin-chev ${open ? 'is-open' : ''}`} aria-hidden="true">
          ▾
        </span>
      </button>

      {open && (
        <div className="gadmin-row-body">
          <table className="gadmin-items">
            <tbody>
              {sel.lines.map((l, i) => (
                <tr key={i}>
                  <td>
                    <span
                      className="gadmin-sdg"
                      style={{ background: PROJECTS[l.id]?.sdg.c || '#555' }}
                    >
                      {l.sdg}
                    </span>
                    {l.name}
                    <span className="gadmin-items-sub">
                      {l.country} · {l.qty} {plural(l.unit, l.qty)} × {money(l.price)}
                    </span>
                  </td>
                  <td className="gadmin-items-amt">{money(l.subtotal)}</td>
                </tr>
              ))}
              <tr className="gadmin-items-total">
                <td>
                  Total · {sel.items} {sel.items === 1 ? 'item' : 'items'} · {sel.goals}{' '}
                  {sel.goals === 1 ? 'SDG' : 'SDGs'}
                </td>
                <td className="gadmin-items-amt">{money(sel.total)}</td>
              </tr>
            </tbody>
          </table>

          <dl className="gadmin-dl">
            {[
              ['Name', sel.name],
              ['Email', sel.email],
              ['Message', sel.message],
              ['Updated by', sel.handledBy],
            ]
              .filter(([, v]) => v)
              .map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>

          <div className="gadmin-actions">
            <a
              className="gadmin-btn gadmin-btn-ghost gadmin-btn-sm"
              href={`mailto:${sel.email}?subject=${encodeURIComponent('Your GEMS World Dialogue selection — next steps')}`}
            >
              Reply by email
            </a>
            {SELECTION_STATUSES.filter((s) => s !== sel.status).map((s) => (
              <button
                key={s}
                type="button"
                className={`gadmin-btn gadmin-btn-sm ${s === 'replied' ? 'gadmin-btn-gold' : 'gadmin-btn-ghost'}`}
                onClick={() => onStatus(sel.id, s)}
                disabled={busy}
              >
                Mark {SELECTION_STATUS_LABELS[s].toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

export default function AdminSelections({ admin, items, counts, totals, configured, truncated, filters }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onStatus(id, status) {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/admin/selections', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      if (res.status === 401) return router.replace('/admin/login?next=/admin/selections');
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
    router.replace({ pathname: '/admin/selections', query }, undefined, { scroll: false });
  };

  return (
    <AdminShell admin={admin} title="Get Involved selections">
      <Head>
        <title>Selections — GEMS Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      {!configured && (
        <div className="gadmin-alert">
          Firestore is not reachable from this deployment, so selections cannot be listed. Each one
          is still emailed to the GEMS inbox. Check the <code>FIREBASE_*</code> values in your
          environment.
        </div>
      )}

      <div className="gadmin-stats">
        <div className="gadmin-stat">
          <span className="gadmin-stat-num">{counts.new || 0}</span>
          <span className="gadmin-stat-label">Awaiting a reply</span>
        </div>
        <div className="gadmin-stat">
          <span className="gadmin-stat-num">{counts.all || 0}</span>
          <span className="gadmin-stat-label">Selections</span>
        </div>
        <div className="gadmin-stat">
          <span className="gadmin-stat-num">{money(totals.all)}</span>
          <span className="gadmin-stat-label">Chosen in total</span>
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
          {counts.all ? 'No selections match this filter.' : 'No selections yet.'}
        </p>
      ) : (
        <div className={`gadmin-list ${busy ? 'is-busy' : ''}`}>
          {items.map((s) => (
            <Row key={s.id} sel={s} onStatus={onStatus} busy={busy} />
          ))}
        </div>
      )}

      {truncated && <p className="gadmin-note">Showing the most recent 500 selections.</p>}
    </AdminShell>
  );
}

export const getServerSideProps = withAdminPage(async (ctx) => {
  const filters = { status: typeof ctx.query.status === 'string' ? ctx.query.status : 'all' };
  const { items, counts, totals, configured, truncated = false } = await listSelections(
    filters
  ).catch((e) => {
    console.error('Selections load failed:', e);
    return { items: [], counts: {}, totals: {}, configured: false };
  });
  return { props: { items, counts, totals, configured, truncated, filters } };
});
