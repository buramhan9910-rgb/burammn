import { verifyWireSignature } from '../lib/signature.js';
import { applyWireEvent } from '../lib/fulfill.js';
import { createWireClient } from '../lib/wire.js';
import { getAdmin } from '../lib/firebase-admin.js';
import { createFirestoreOrders } from '../lib/firestore-orders.js';
import { readRawBody } from './_read.js';

export const config = { api: { bodyParser: false } };

async function maybeEmail(order) {
  const hook = process.env.ORDER_EMAIL_WEBHOOK;
  if (!hook || !order) return;
  try {
    await fetch(hook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'order.paid',
        orderId: order.id,
        email: order.email,
        title: order.title,
        productType: order.type,
      }),
    });
  } catch {
    // Email is optional. The buyer can still open the order page.
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Зөвшөөрөгдөөгүй.' });
  const secret = process.env.WIRE_WEBHOOK_SECRET;
  if (!secret) return res.status(503).send('webhook_not_configured');
  try {
    const raw = await readRawBody(req);
    const header = req.headers['wirepayment-signature'] || req.headers['WirePayment-Signature'];
    const verdict = verifyWireSignature(raw, header, secret);
    if (!verdict.ok) return res.status(400).send('bad signature');
    const event = JSON.parse(raw.toString('utf8'));
    const admin = getAdmin();
    const orders = createFirestoreOrders(admin.firestore());
    const wire = process.env.WIRE_API_KEY
      ? createWireClient({ apiKey: process.env.WIRE_API_KEY, baseUrl: process.env.WIRE_API_BASE || 'https://api.wire.mn' })
      : null;
    const result = await applyWireEvent({
      db: orders,
      event,
      getIntent: (id) => (wire ? wire.getIntent(id) : Promise.resolve(event.data)),
    });
    if (result.paid && result.orderId) {
      const order = await orders.get(result.orderId);
      await maybeEmail(order);
    }
    return res.status(200).json({ ok: true });
  } catch (error) {
    return res.status(500).json({ error: 'webhook_failed' });
  }
}
