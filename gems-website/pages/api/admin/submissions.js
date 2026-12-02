// Admin actions on a submission. Gated on the session cookie by withAdminApi,
// so an unauthenticated request never reaches the handler.
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '../../../lib/firebase/admin';
import { withAdminApi } from '../../../lib/firebase/session';
import { STATUSES } from '../../../lib/admin-data';
import { SUBMISSIONS } from '../../../lib/submissions';

async function handler(req, res, session) {
  const { id } = req.body || {};
  if (!id || typeof id !== 'string') return res.status(400).json({ error: 'Missing id.' });
  const doc = adminDb().collection(SUBMISSIONS).doc(id);

  if (req.method === 'PATCH') {
    const { status } = req.body || {};
    if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Unknown status.' });
    try {
      // Who changed it and when, so the trail survives the next admin.
      await doc.update({
        status,
        handledBy: session.email || session.uid,
        handledAt: FieldValue.serverTimestamp(),
      });
    } catch (e) {
      console.error('Status update failed:', e);
      return res.status(502).json({ error: 'Could not update that submission.' });
    }
    return res.status(200).json({ ok: true, status });
  }

  if (req.method === 'DELETE') {
    try {
      await doc.delete();
    } catch (e) {
      console.error('Delete failed:', e);
      return res.status(502).json({ error: 'Could not delete that submission.' });
    }
    return res.status(200).json({ ok: true });
  }

  res.setHeader('Allow', 'PATCH, DELETE');
  return res.status(405).json({ error: 'Method not allowed.' });
}

export default withAdminApi(handler);
