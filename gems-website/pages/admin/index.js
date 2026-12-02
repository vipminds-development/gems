import Head from 'next/head';
import { useRouter } from 'next/router';
import { useState } from 'react';
import AdminShell from '../../components/AdminShell';
import { listSubmissions } from '../../lib/admin-data';
import { withAdminPage } from '../../lib/firebase/session';
import { FORMS } from '../../lib/submissions';

const TYPE_TABS = [
  { key: 'all', label: 'All' },
  ...Object.entries(FORMS).map(([key, f]) => ({ key, label: f.label })),
];

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'read', label: 'Read' },
  { key: 'archived', label: 'Archived' },
];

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

function Row({ item, onChange, onDelete, busy }) {
  const [open, setOpen] = useState(false);
  const form = FORMS[item.type];
  // Every field the form collected that this particular record actually has —
  // so the Idea form does not show six empty rows.
  const details = [
    ['Organisation', item.org],
    ['Title / Role', item.title],
    ['Country', item.country],
    ['Writing as', item.interest],
  ].filter(([, v]) => v);

  return (
    <article className={`gadmin-row is-${item.status}`}>
      <button type="button" className="gadmin-row-head" onClick={() => setOpen((o) => !o)}>
        <span className={`gadmin-dot is-${item.status}`} aria-hidden="true" />
        <span className="gadmin-row-name">
          {item.name}
          <em>{item.email}</em>
        </span>
        <span className="gadmin-tag">{form?.label || item.type}</span>
        <span className="gadmin-row-when">{when(item.createdAt)}</span>
        <span className={`gadmin-chev ${open ? 'is-open' : ''}`} aria-hidden="true">
          ▾
        </span>
      </button>

      {open && (
        <div className="gadmin-row-body">
          {details.length > 0 && (
            <dl className="gadmin-dl">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}

          {item.message && <blockquote className="gadmin-message">{item.message}</blockquote>}

          {item.type === 'interest' && (
            <p className="gadmin-consents">
              {item.consent ? '✓ Consented to contact' : '✗ No contact consent'}
              {' · '}
              {item.updates ? '✓ Wants updates' : '✗ No updates'}
            </p>
          )}

          <div className="gadmin-actions">
            <a className="gadmin-btn gadmin-btn-ghost gadmin-btn-sm" href={`mailto:${item.email}`}>
              Reply by email
            </a>
            {item.status !== 'read' && (
              <button
                type="button"
                className="gadmin-btn gadmin-btn-ghost gadmin-btn-sm"
                onClick={() => onChange(item.id, 'read')}
                disabled={busy}
              >
                Mark read
              </button>
            )}
            {item.status !== 'archived' && (
              <button
                type="button"
                className="gadmin-btn gadmin-btn-ghost gadmin-btn-sm"
                onClick={() => onChange(item.id, 'archived')}
                disabled={busy}
              >
                Archive
              </button>
            )}
            {item.status === 'archived' && (
              <button
                type="button"
                className="gadmin-btn gadmin-btn-ghost gadmin-btn-sm"
                onClick={() => onChange(item.id, 'new')}
                disabled={busy}
              >
                Restore
              </button>
            )}
            <button
              type="button"
              className="gadmin-btn gadmin-btn-danger gadmin-btn-sm"
              onClick={() => onDelete(item.id)}
              disabled={busy}
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

export default function AdminInbox({ admin, items, counts, configured, truncated, filters }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // The list is rendered on the server, so after a change the simplest correct
  // refresh is to re-run getServerSideProps rather than mirror the state here.
  const reload = () => router.replace(router.asPath, undefined, { scroll: false });

  async function send(method, body) {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/admin/submissions', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.status === 401) {
        // The session expired while the page was open.
        router.replace('/admin/login?next=/admin');
        return;
      }
      if (!res.ok) {
        const b = await res.json().catch(() => ({}));
        throw new Error(b.error || 'That did not work.');
      }
      await reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const setStatus = (id, status) => send('PATCH', { id, status });
  const remove = (id) => {
    if (!window.confirm('Delete this submission permanently? This cannot be undone.')) return;
    return send('DELETE', { id });
  };

  const setFilter = (key, value) => {
    const query = { ...filters, [key]: value };
    // Keep the URL clean — an "all" filter is the default, not worth stating.
    for (const k of Object.keys(query)) if (query[k] === 'all') delete query[k];
    router.replace({ pathname: '/admin', query }, undefined, { scroll: false });
  };

  return (
    <AdminShell admin={admin} title="Inbox">
      <Head>
        <title>Inbox — GEMS Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      {!configured && (
        <div className="gadmin-alert">
          Firestore is not reachable from this deployment. Check the <code>FIREBASE_*</code> values
          in your environment.
        </div>
      )}

      <div className="gadmin-stats">
        <div className="gadmin-stat">
          <span className="gadmin-stat-num">{counts.new || 0}</span>
          <span className="gadmin-stat-label">New</span>
        </div>
        <div className="gadmin-stat">
          <span className="gadmin-stat-num">{counts.interest || 0}</span>
          <span className="gadmin-stat-label">Expressions of Interest</span>
        </div>
        <div className="gadmin-stat">
          <span className="gadmin-stat-num">{counts.idea || 0}</span>
          <span className="gadmin-stat-label">Shared Ideas</span>
        </div>
        <div className="gadmin-stat">
          <span className="gadmin-stat-num">{counts.all || 0}</span>
          <span className="gadmin-stat-label">Total</span>
        </div>
      </div>

      <div className="gadmin-filters">
        <div className="gadmin-tabs">
          {TYPE_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`gadmin-tab ${filters.type === t.key ? 'is-active' : ''}`}
              onClick={() => setFilter('type', t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="gadmin-tabs">
          {STATUS_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`gadmin-tab ${filters.status === t.key ? 'is-active' : ''}`}
              onClick={() => setFilter('status', t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="gadmin-error">{error}</div>}

      {items.length === 0 ? (
        <p className="gadmin-empty">
          {counts.all ? 'Nothing matches this filter.' : 'No submissions yet.'}
        </p>
      ) : (
        <div className={`gadmin-list ${busy ? 'is-busy' : ''}`}>
          {items.map((item) => (
            <Row key={item.id} item={item} onChange={setStatus} onDelete={remove} busy={busy} />
          ))}
        </div>
      )}

      {truncated && (
        <p className="gadmin-note">
          Showing the most recent 500 submissions. Older records are still in Firestore.
        </p>
      )}
    </AdminShell>
  );
}

export const getServerSideProps = withAdminPage(async (ctx) => {
  const filters = {
    type: typeof ctx.query.type === 'string' ? ctx.query.type : 'all',
    status: typeof ctx.query.status === 'string' ? ctx.query.status : 'all',
  };
  const { items, counts, configured, truncated = false } = await listSubmissions(filters).catch(
    (e) => {
      console.error('Inbox load failed:', e);
      return { items: [], counts: {}, configured: false };
    }
  );
  return { props: { items, counts, configured, truncated, filters } };
});
