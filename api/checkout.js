import crypto from 'node:crypto';
import { createWireClient } from '../lib/wire.js';
import { startCheckout } from '../lib/checkout.js';
import { getAdmin } from '../lib/firebase-admin.js';
import { createFirestoreOrders } from '../lib/firestore-orders.js';
import { publicOrigin } from './_read.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Зөвшөөрөгдөөгүй.' });
  if (req.body && req.body.company) return res.status(200).json({ ok: true, ignored: true });
  try {
    const db = getAdmin().firestore();
    const productId = String(req.body?.productId || '');
    const productDoc = await db.collection('products').doc(productId).get();
    if (!productDoc.exists) return res.status(404).json({ error: 'Бүтээгдэхүүн олдсонгүй.' });
    const wire = createWireClient({
      apiKey: process.env.WIRE_API_KEY,
      baseUrl: process.env.WIRE_API_BASE || 'https://api.wire.mn',
    });
    const qrImage = async (text) => {
      const QR = await import('qrcode');
      return QR.toDataURL(text, { margin: 1, width: 280 });
    };
    const result = await startCheckout({
      wire,
      orders: createFirestoreOrders(db),
      product: { id: productDoc.id, ...productDoc.data() },
      buyer: req.body || {},
      orderId: crypto.randomUUID(),
      origin: publicOrigin(req),
      qrImage,
    });
    return res.status(result.status).json(result.error ? { error: result.error } : result);
  } catch (error) {
    const status = error.status && error.status < 500 ? error.status : (error.status || 502);
    return res.status(status >= 400 ? status : 502).json({
      error: error.code === 'WIRE_API_KEY is not set' || error.message === 'WIRE_API_KEY is not set'
        ? 'Төлбөр одоогоор холбогдоогүй.'
        : (error.message || 'Төлбөр эхлүүлж чадсангүй.'),
    });
  }
}
