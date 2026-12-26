import { presentNextAction } from './wire.js';

const COURSES = new Set([
  'ebook',
  'course',
]);

export function assertBuyer(buyer) {
  const name = String(buyer?.name || '').trim();
  const email = String(buyer?.email || '').trim().toLowerCase();
  const phone = String(buyer?.phone || '').trim();
  if (name.length < 2 || name.length > 80) return { error: 'Нэрээ бичнэ үү.' };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120) return { error: 'Имэйл хаягаа зөв оруулна уу.' };
  if (phone && !/^[0-9+\-\s]{8,20}$/.test(phone)) return { error: 'Утасны дугаараа шалгана уу.' };
  return { name, email, phone };
}

export function assertProduct(product) {
  if (!product || product.active !== true) return { error: 'Энэ бүтээгдэхүүн одоогоор нээлттэй биш.' };
  const price = Number(product.price);
  if (!Number.isInteger(price) || price < 1 || price > 1000000000) return { error: 'Үнэ тохироогүй байна.' };
  if (!COURSES.has(product.type)) return { error: 'Бүтээгдэхүүний төрөл тохирохгүй байна.' };
  return { price };
}

export async function startCheckout({ wire, orders, product, buyer, orderId, origin, qrImage }) {
  const person = assertBuyer(buyer);
  if (person.error) return { status: 400, error: person.error };
  const goods = assertProduct(product);
  if (goods.error) return { status: 400, error: goods.error };

  await orders.create({
    id: orderId,
    productId: product.id,
    title: product.title,
    type: product.type,
    storagePath: product.storagePath || '',
    amount: goods.price,
    currency: 'MNT',
    name: person.name,
    email: person.email,
    phone: person.phone,
    status: 'pending',
  });

  const description = String(product.title || 'buram.mn').slice(0, 180);
  const intent = await wire.createIntent({
    amount: goods.price,
    description,
    metadata: { order_id: orderId, product_id: product.id },
    idempotencyKey: `${orderId}-create`,
  });
  await orders.attachIntent(orderId, intent.id);

  const confirmed = await wire.confirmIntent(intent.id, {
    returnUrl: `${origin}/order?id=${encodeURIComponent(orderId)}&email=${encodeURIComponent(person.email)}`,
    idempotencyKey: `${orderId}-confirm`,
  });
  const payment = presentNextAction(confirmed.next_action);
  if (!payment.imageUrl && payment.qrText && qrImage) {
    payment.imageUrl = await qrImage(payment.qrText);
  }
  delete payment.qrText;
  return {
    status: 200,
    orderId,
    amount: goods.price,
    orderStatus: 'pending',
    expiresAt: confirmed.expires_at || null,
    payment,
  };
}
