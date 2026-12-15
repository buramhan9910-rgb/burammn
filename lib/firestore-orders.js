export function createFirestoreOrders(db) {
  const orders = db.collection('orders');
  const events = db.collection('webhookEvents');
  const access = db.collection('courseAccess');

  async function findByIntent(intentId) {
    const snap = await orders.where('wirePaymentIntentId', '==', intentId).limit(1).get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return { id: doc.id, ref: doc.ref, ...doc.data() };
  }

  return {
    async create(order) {
      await orders.doc(order.id).set({
        ...order,
        wirePaymentIntentId: null,
        paidAt: null,
        createdAt: new Date().toISOString(),
      });
    },
    async attachIntent(id, intentId) {
      await orders.doc(id).update({ wirePaymentIntentId: intentId });
    },
    async get(id) {
      const doc = await orders.doc(id).get();
      return doc.exists ? { id: doc.id, ...doc.data() } : null;
    },
    async hasEvent(id) {
      const doc = await events.doc(id).get();
      return doc.exists;
    },
    async saveEvent(id, type) {
      await events.doc(id).set({ type: type || null, at: new Date().toISOString() });
    },
    async markPaid(intentId, info = {}) {
      const order = await findByIntent(intentId);
      if (!order) return { missing: true };
      if (order.status === 'paid') return { already: true, orderId: order.id };
      await order.ref.update({
        status: 'paid',
        paidAt: new Date().toISOString(),
        lastEventId: info.eventId || null,
      });
      if (order.type === 'course') {
        const key = `${order.email}__${order.productId}`.replace(/[^a-z0-9_@.-]+/gi, '_');
        await access.doc(key).set({
          email: order.email,
          productId: order.productId,
          productTitle: order.title || '',
          orderId: order.id,
          grantedAt: new Date().toISOString(),
        }, { merge: true });
      }
      return { paid: true, orderId: order.id, type: order.type };
    },
    async markClosed(intentId, status) {
      const order = await findByIntent(intentId);
      if (!order) return { missing: true };
      if (order.status === 'paid') return { already: true, orderId: order.id };
      await order.ref.update({ status });
      return { closed: true, orderId: order.id, status };
    },
  };
}
