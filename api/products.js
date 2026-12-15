import { getAdmin } from '../lib/firebase-admin.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Зөвшөөрөгдөөгүй.' });
  try {
    const db = getAdmin().firestore();
    const snap = await db.collection('products').where('active', '==', true).get();
    const products = snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .filter((item) => Number.isInteger(Number(item.price)) && Number(item.price) >= 1)
      .map((item) => ({
        id: item.id,
        title: item.title || '',
        description: item.description || '',
        price: Number(item.price),
        type: item.type,
      }));
    return res.status(200).json({ products });
  } catch (error) {
    const status = error.status || 503;
    return res.status(status).json({ error: 'Дэлгүүр одоогоор нээгдээгүй.', products: [] });
  }
}
