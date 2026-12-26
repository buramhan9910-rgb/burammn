import test from 'node:test';
import assert from 'node:assert/strict';
import { signWirePayload, verifyWireSignature } from '../lib/signature.js';
import { applyWireEvent } from '../lib/fulfill.js';
import { startCheckout } from '../lib/checkout.js';
import { createMemoryOrders } from '../lib/memory-orders.js';

const SECRET = 'whsec_test_secret';

function event(type, intentId, extra = {}) {
  return {
    id: extra.id || `evt_${type}_${intentId}`,
    object: 'event',
    type,
    data: {
      id: intentId,
      object: 'payment_intent',
      status: extra.status || 'succeeded',
      amount: extra.amount ?? 5000,
      currency: 'MNT',
      ...extra.data,
    },
  };
}

test('signature accepts a fresh matching header and rejects tampering', () => {
  const body = JSON.stringify({ id: 'evt_1', type: 'payment_intent.succeeded' });
  const t = '1717000000';
  const v1 = signWirePayload(SECRET, t, body);
  const header = `t=${t},v1=${v1}`;
  assert.equal(verifyWireSignature(body, header, SECRET, 1717000010).ok, true);
  assert.equal(verifyWireSignature(body + ' ', header, SECRET, 1717000010).ok, false);
  assert.equal(verifyWireSignature(body, header, SECRET, 1717000500).reason, 'stale');
});

test('checkout creates an intent, confirms it, and returns QR without the secret', async () => {
  const orders = createMemoryOrders();
  const calls = [];
  const wire = {
    async createIntent(input) {
      calls.push(['create', input.idempotencyKey, input.amount]);
      return { id: 'pi_test', status: 'requires_payment_method', client_secret: 'cs_secret' };
    },
    async confirmIntent(id, input) {
      calls.push(['confirm', id, input.idempotencyKey]);
      return {
        id,
        status: 'requires_action',
        client_secret: 'cs_secret',
        expires_at: 1800000000,
        next_action: {
          type: 'qr',
          qr: {
            text: '000201',
            image_url: 'https://cdn.example/qr.png',
            deeplinks: [{ name: 'Хаан банк', link: 'khanbank://pay?x=1' }],
          },
        },
      };
    },
  };
  const result = await startCheckout({
    wire,
    orders,
    orderId: 'ord_1',
    origin: 'https://www.buram.mn',
    product: { id: 'p1', title: 'Үл таних эмэгтэйн өдрийн тэмдэглэл', type: 'ebook', price: 5000, active: true },
    buyer: { name: 'Дорж', email: 'Buyer@Example.com', phone: '99112233' },
  });
  assert.equal(result.status, 200);
  assert.equal(result.payment.imageUrl, 'https://cdn.example/qr.png');
  assert.equal(result.payment.deeplinks[0].name, 'Хаан банк');
  assert.equal(JSON.stringify(result).includes('cs_secret'), false);
  assert.deepEqual(calls, [
    ['create', 'ord_1-create', 5000],
    ['confirm', 'pi_test', 'ord_1-confirm'],
  ]);
  assert.equal(orders.orders.get('ord_1').email, 'buyer@example.com');
  assert.equal(orders.orders.get('ord_1').status, 'pending');
});

test('webhook success grants course access once, and a replay does not grant again', async () => {
  const orders = createMemoryOrders();
  await orders.create({
    id: 'ord_c',
    productId: 'course_1',
    title: 'Бичих ур чадварын сургалт',
    type: 'course',
    amount: 1000,
    email: 'a@b.c',
    status: 'pending',
  });
  await orders.attachIntent('ord_c', 'pi_course');
  const getIntent = async () => ({ id: 'pi_course', status: 'succeeded', amount: 1000 });
  const first = await applyWireEvent({
    db: orders,
    getIntent,
    event: event('payment_intent.succeeded', 'pi_course', { id: 'evt_ok', amount: 1000 }),
  });
  const second = await applyWireEvent({
    db: orders,
    getIntent,
    event: event('payment_intent.succeeded', 'pi_course', { id: 'evt_ok', amount: 1000 }),
  });
  assert.equal(first.paid, true);
  assert.equal(second.duplicate, true);
  assert.equal(orders.orders.get('ord_c').status, 'paid');
  assert.equal(orders.courseAccess.size, 1);
});

test('canceled webhook closes an unpaid order and does not grant access', async () => {
  const orders = createMemoryOrders();
  await orders.create({ id: 'ord_x', productId: 'p', type: 'ebook', amount: 1000, email: 'a@b.c', status: 'pending' });
  await orders.attachIntent('ord_x', 'pi_x');
  const result = await applyWireEvent({
    db: orders,
    getIntent: async () => ({ status: 'canceled' }),
    event: event('payment_intent.canceled', 'pi_x', { id: 'evt_cancel', status: 'canceled' }),
  });
  assert.equal(result.closed, true);
  assert.equal(orders.orders.get('ord_x').status, 'expired');
  assert.equal(orders.courseAccess.size, 0);
});

test('success is ignored when Wire still says the intent is unpaid', async () => {
  const orders = createMemoryOrders();
  await orders.create({ id: 'ord_y', productId: 'p', type: 'course', amount: 1000, email: 'a@b.c', status: 'pending' });
  await orders.attachIntent('ord_y', 'pi_y');
  const result = await applyWireEvent({
    db: orders,
    getIntent: async () => ({ id: 'pi_y', status: 'requires_action', amount: 1000 }),
    event: event('payment_intent.succeeded', 'pi_y', { id: 'evt_lie' }),
  });
  assert.equal(result.reason, 'not_succeeded');
  assert.equal(orders.orders.get('ord_y').status, 'pending');
});

test('a bad signature is rejected before fulfillment', () => {
  const verdict = verifyWireSignature('{}', 't=1717000000,v1=deadbeef', SECRET, 1717000001);
  assert.equal(verdict.ok, false);
});
