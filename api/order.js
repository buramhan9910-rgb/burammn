import { createWireClient } from '../lib/wire.js';
import { applyWireEvent } from '../lib/fulfill.js';
import { getAdmin, signedDownload } from '../lib/firebase-admin.js';
import { createFirestoreOrders } from '../lib/firestore-orders.js';

function view(order, downloadUrl) {
  const paid = order.status === 'paid';
  const base = {
    orderId: order.id,
    title: order.title || '',
    type: order.type,
    amount: order.amount,
    status: order.status,
  };
  if (!paid) return base;
  if (order.type === 'course') {
    return { ...base, message: 'Сургалт таны имэйлд нээгдлээ.' };
  }
  return {
    ...base,
    downloadUrl: downloadUrl || null,
    message: downloadUrl ? 'Татах холбоос 24 цаг хүчинтэй.' : 'Файл хараахан холбогдоогүй. Бид дараа нь хүргэнэ.',
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Зөвшөөрөгдөөгүй.' });
  const orderId = String(req.query.id || '');
  const email = String(req.query.email || '').trim().toLowerCase();
  if (!orderId || !email) return res.status(400).json({ error: 'Захиалгын дугаар, имэйл хоёрыг оруулна уу.' });
  try {
    const admin = getAdmin();
    const orders = createFirestoreOrders(admin.firestore());
    let order = await orders.get(orderId);
    if (!order || order.email !== email) return res.status(404).json({ error: 'Захиалга олдсонгүй.' });

    if (order.status === 'pending' && order.wirePaymentIntentId && process.env.WIRE_API_KEY) {
      const wire = createWireClient({
        apiKey: process.env.WIRE_API_KEY,
        baseUrl: process.env.WIRE_API_BASE || 'https://api.wire.mn',
      });
      const intent = await wire.getIntent(order.wirePaymentIntentId);
      if (intent.status === 'succeeded') {
        await applyWireEvent({
          db: orders,
          getIntent: async () => intent,
          event: {
            id: `poll_${order.wirePaymentIntentId}`,
            type: 'payment_intent.succeeded',
            data: { id: order.wirePaymentIntentId, object: 'payment_intent', status: 'succeeded', amount: intent.amount, currency: 'MNT' },
          },
        });
      } else if (intent.status === 'canceled' || (intent.expires_at && intent.expires_at * 1000 < Date.now())) {
        await orders.markClosed(order.wirePaymentIntentId, 'expired');
      } else if (intent.status === 'payment_failed') {
        await orders.markClosed(order.wirePaymentIntentId, 'failed');
      }
      order = await orders.get(orderId);
    }

    let downloadUrl = null;
    if (order.status === 'paid' && order.type === 'ebook' && order.storagePath) {
      downloadUrl = await signedDownload(order.storagePath);
    }
    return res.status(200).json(view(order, downloadUrl));
  } catch (error) {
    return res.status(error.status || 503).json({ error: 'Захиалгыг шалгаж чадсангүй.' });
  }
}
