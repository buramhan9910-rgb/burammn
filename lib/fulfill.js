export async function applyWireEvent({ db, event, getIntent }) {
  if (!event || typeof event !== 'object' || !event.id || !event.type) {
    return { ok: false, status: 400, reason: 'bad_event' };
  }
  if (await db.hasEvent(event.id)) return { ok: true, status: 200, duplicate: true };

  if (event.type === 'endpoint.verification') {
    await db.saveEvent(event.id, event.type);
    return { ok: true, status: 200, verified: true };
  }

  const intentId = event.data?.id;
  if (!intentId || event.data?.object === 'refund') return { ok: true, status: 200, ignored: true };

  if (event.type === 'payment_intent.succeeded') {
    const fresh = await getIntent(intentId);
    if (!fresh || fresh.status !== 'succeeded') return { ok: true, status: 200, ignored: true, reason: 'not_succeeded' };
    if (event.data.amount != null && fresh.amount != null && Number(event.data.amount) !== Number(fresh.amount)) {
      return { ok: true, status: 200, ignored: true, reason: 'amount_mismatch' };
    }
    const result = await db.markPaid(intentId, { eventId: event.id });
    await db.saveEvent(event.id, event.type);
    return { ok: true, status: 200, ...result };
  }

  if (event.type === 'payment_intent.payment_failed' || event.type === 'payment_intent.canceled') {
    const status = event.type === 'payment_intent.canceled' ? 'expired' : 'failed';
    const result = await db.markClosed(intentId, status);
    await db.saveEvent(event.id, event.type);
    return { ok: true, status: 200, ...result };
  }

  await db.saveEvent(event.id, event.type);
  return { ok: true, status: 200, ignored: true };
}
