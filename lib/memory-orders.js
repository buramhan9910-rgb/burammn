export function createMemoryOrders() {
  const orders = new Map();
  const byIntent = new Map();
  const events = new Set();
  const courseAccess = new Map();

  function findByIntent(intentId) {
    const id = byIntent.get(intentId);
    return id ? orders.get(id) : null;
  }

  return {
    orders,
    courseAccess,
    async create(order) {
      orders.set(order.id, { ...order, wirePaymentIntentId: null, paidAt: null });
    },
    async attachIntent(id, intentId) {
      const order = orders.get(id);
      order.wirePaymentIntentId = intentId;
      byIntent.set(intentId, id);
    },
    async get(id) {
      return orders.get(id) || null;
    },
    async hasEvent(id) {
      return events.has(id);
    },
    async saveEvent(id) {
      events.add(id);
    },
    async markPaid(intentId, info = {}) {
      const order = findByIntent(intentId);
      if (!order) return { missing: true };
      if (order.status === 'paid') return { already: true, orderId: order.id };
      order.status = 'paid';
      order.paidAt = new Date().toISOString();
      order.lastEventId = info.eventId || null;
      if (order.type === 'course') {
        const key = `${order.email}::${order.productId}`;
        courseAccess.set(key, { email: order.email, productId: order.productId, orderId: order.id });
      }
      return { paid: true, orderId: order.id, type: order.type };
    },
    async markClosed(intentId, status) {
      const order = findByIntent(intentId);
      if (!order) return { missing: true };
      if (order.status === 'paid') return { already: true, orderId: order.id };
      order.status = status;
      return { closed: true, orderId: order.id, status };
    },
  };
}
