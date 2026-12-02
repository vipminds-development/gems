// Confirming a sponsorship order.
//
// Square's hosted checkout tells this system nothing, so an order's status is a
// person's judgement made against Square's own dashboard. That is why the change
// is recorded with who made it and when: the audit trail is the point, since
// "paid" here means someone looked and said so.
import { FieldValue } from 'firebase-admin/firestore';
import { ORDERS } from '../../../lib/admin-data';
import { ORDER_STATUSES } from '../../../lib/statuses';
import { adminDb } from '../../../lib/firebase/admin';
import { withAdminApi } from '../../../lib/firebase/session';

async function handler(req, res, session) {
  if (req.method !== 'PATCH') {
    res.setHeader('Allow', 'PATCH');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const { id, status } = req.body || {};
  if (!id || typeof id !== 'string') return res.status(400).json({ error: 'Missing id.' });
  if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ error: 'Unknown status.' });

  try {
    await adminDb()
      .collection(ORDERS)
      .doc(id)
      .update({
        status,
        handledBy: session.email || session.uid,
        handledAt: FieldValue.serverTimestamp(),
      });
  } catch (e) {
    console.error('Order status update failed:', e);
    return res.status(502).json({ error: 'Could not update that order.' });
  }

  // Deliberately not deletable: an order is a record of a commitment, and money
  // may have changed hands against it. Cancelled is a status, not a removal.
  return res.status(200).json({ ok: true, status });
}

export default withAdminApi(handler);
