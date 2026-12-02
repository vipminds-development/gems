// Reads for the admin screens. Server-only — it imports the Admin SDK.
import { SUBMISSIONS } from './submissions';
import { adminDb, isConfigured } from './firebase/admin';

/** Where sponsorship orders land. Written by gems-invitation, read here. */
export const ORDERS = 'orders';

// Re-exported so server callers can keep importing them from here.
export { STATUSES, ORDER_STATUSES } from './statuses';

// How many records the inbox holds in memory at once.
//
// Filtering happens here rather than in the query on purpose: a Firestore
// `where(...)` combined with `orderBy('createdAt')` needs a composite index per
// combination, which is a lot of setup for an inbox that will hold hundreds of
// rows, not millions. If this collection ever outgrows one page, swap to real
// queries and add the indexes then.
const PAGE = 500;

/** Plain objects only — Firestore Timestamps cannot cross the SSR boundary. */
function serialize(doc) {
  const d = doc.data();
  return {
    id: doc.id,
    type: d.type || 'interest',
    source: d.source || 'gems-website',
    status: d.status || 'new',
    name: d.name || '',
    email: d.email || '',
    org: d.org || '',
    title: d.title || '',
    country: d.country || '',
    interest: d.interest || '',
    message: d.message || '',
    updates: Boolean(d.updates),
    consent: Boolean(d.consent),
    // serverTimestamp() is momentarily null on a just-written doc.
    createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : null,
  };
}

/**
 * Latest submissions, newest first, optionally narrowed by type and status.
 * Counts are always for the unfiltered set, so the tab badges do not change as
 * you filter.
 */
export async function listSubmissions({ type = 'all', status = 'all' } = {}) {
  if (!isConfigured()) return { items: [], counts: {}, configured: false };

  const snap = await adminDb()
    .collection(SUBMISSIONS)
    .orderBy('createdAt', 'desc')
    .limit(PAGE)
    .get();

  const all = snap.docs.map(serialize);
  const counts = { all: all.length };
  for (const s of all) {
    counts[s.status] = (counts[s.status] || 0) + 1;
    counts[s.type] = (counts[s.type] || 0) + 1;
  }

  const items = all.filter(
    (s) => (type === 'all' || s.type === type) && (status === 'all' || s.status === status)
  );

  return { items, counts, configured: true, truncated: all.length === PAGE };
}

/** Plain objects only — Firestore Timestamps cannot cross the SSR boundary. */
function serializeOrder(doc) {
  const d = doc.data();
  return {
    id: doc.id,
    source: d.source || 'gems-invitation',
    status: d.status || 'awaiting-payment',
    company: d.company || '',
    signatory: d.signatory || d.name || '',
    email: d.email || '',
    phone: d.phone || '',
    signature: d.signature || '',
    signedOn: d.signedOn || null,
    total: typeof d.total === 'number' ? d.total : 0,
    currency: d.currency || 'USD',
    items: Array.isArray(d.items) ? d.items : [],
    createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : null,
    handledBy: d.handledBy || null,
    handledAt: d.handledAt?.toDate ? d.handledAt.toDate().toISOString() : null,
  };
}

/**
 * Sponsorship orders, newest first.
 *
 * Filtering is in memory for the same reason the inbox does it: a Firestore
 * `where` combined with `orderBy` needs a composite index per combination, and
 * this collection holds tens of orders, not millions. The totals are worth more
 * than the list here — an order is money promised, so the awaiting-payment sum
 * is what someone actually needs to see.
 */
export async function listOrders({ status = 'all' } = {}) {
  if (!isConfigured()) return { items: [], counts: {}, totals: {}, configured: false };

  const snap = await adminDb().collection(ORDERS).orderBy('createdAt', 'desc').limit(PAGE).get();
  const all = snap.docs.map(serializeOrder);

  const counts = { all: all.length };
  const totals = { all: 0 };
  for (const o of all) {
    counts[o.status] = (counts[o.status] || 0) + 1;
    totals[o.status] = (totals[o.status] || 0) + o.total;
    totals.all += o.total;
  }

  const items = all.filter((o) => status === 'all' || o.status === status);
  return { items, counts, totals, configured: true, truncated: all.length === PAGE };
}

/** Where Get Involved selections land. Written by /api/selections. */
export const SELECTIONS = 'selections';

/** Plain objects only — Firestore Timestamps cannot cross the SSR boundary. */
function serializeSelection(doc) {
  const d = doc.data();
  return {
    id: doc.id,
    status: d.status || 'new',
    name: d.name || '',
    email: d.email || '',
    message: d.message || '',
    lines: Array.isArray(d.lines) ? d.lines : [],
    items: typeof d.items === 'number' ? d.items : 0,
    goals: typeof d.goals === 'number' ? d.goals : 0,
    total: typeof d.total === 'number' ? d.total : 0,
    createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : null,
    handledBy: d.handledBy || null,
    handledAt: d.handledAt?.toDate ? d.handledAt.toDate().toISOString() : null,
  };
}

/** Get Involved selections, newest first. In-memory filtering, as above. */
export async function listSelections({ status = 'all' } = {}) {
  if (!isConfigured()) return { items: [], counts: {}, totals: {}, configured: false };

  const snap = await adminDb().collection(SELECTIONS).orderBy('createdAt', 'desc').limit(PAGE).get();
  const all = snap.docs.map(serializeSelection);

  const counts = { all: all.length };
  const totals = { all: 0 };
  for (const s of all) {
    counts[s.status] = (counts[s.status] || 0) + 1;
    totals[s.status] = (totals[s.status] || 0) + s.total;
    totals.all += s.total;
  }

  const items = all.filter((s) => status === 'all' || s.status === status);
  return { items, counts, totals, configured: true, truncated: all.length === PAGE };
}
