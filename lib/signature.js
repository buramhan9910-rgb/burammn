import crypto from 'node:crypto';

export const SIGNATURE_HEADER = 'wirepayment-signature';
export const DEFAULT_TOLERANCE_SECONDS = 300;

export function signWirePayload(secret, timestamp, rawBody) {
  const body = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody);
  return crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
}

export function verifyWireSignature(rawBody, header, secret, nowSeconds = Date.now() / 1000, tolerance = DEFAULT_TOLERANCE_SECONDS) {
  if (!secret || !header) return { ok: false, reason: 'missing' };
  const parts = Object.fromEntries(
    String(header).split(',').map((piece) => {
      const idx = piece.indexOf('=');
      if (idx < 0) return [piece.trim(), ''];
      return [piece.slice(0, idx).trim(), piece.slice(idx + 1).trim()];
    }),
  );
  const timestamp = Number(parts.t);
  const given = parts.v1 || '';
  if (!Number.isFinite(timestamp) || !given) return { ok: false, reason: 'malformed' };
  if (Math.abs(nowSeconds - timestamp) > tolerance) return { ok: false, reason: 'stale' };
  const expected = signWirePayload(secret, parts.t, rawBody);
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { ok: false, reason: 'mismatch' };
  return { ok: true };
}
