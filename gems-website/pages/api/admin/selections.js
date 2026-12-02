// Marking a Get Involved selection as replied to, or archived.
//
// Who changed it and when is kept, so the team can see who already wrote back
// to a person before anyone writes to them twice.
import { FieldValue } from 'firebase-admin/firestore';
import { SELECTIONS } from '../../../lib/admin-data';
import { SELECTION_STATUSES } from '../../../lib/statuses';
import { adminDb } from '../../../lib/firebase/admin';
import { withAdminApi } from '../../../lib/firebase/session';

async function handler(req, res, session) {
  if (req.method !== 'PATCH') {
    res.setHeader('Allow', 'PATCH');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const { id, status } = req.body || {};
  if (!id || typeof id !== 'string') return res.status(400).json({ error: 'Missing id.' });
  if (!SELECTION_STATUSES.includes(status)) return res.status(400).json({ error: 'Unknown status.' });

  try {
    await adminDb()
      .collection(SELECTIONS)
      .doc(id)
      .update({
        status,
        handledBy: session.email || session.uid,
        handledAt: FieldValue.serverTimestamp(),
      });
  } catch (e) {
    console.error('Selection status update failed:', e);
    return res.status(502).json({ error: 'Could not update that selection.' });
  }

  return res.status(200).json({ ok: true, status });
}

export default withAdminApi(handler);
