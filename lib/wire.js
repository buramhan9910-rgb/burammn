const DEFAULT_BASE = 'https://api.wire.mn';

export function createWireClient({ apiKey, baseUrl = DEFAULT_BASE, fetchImpl = fetch } = {}) {
  if (!apiKey) throw new Error('WIRE_API_KEY is not set');

  async function request(method, path, { body, idempotencyKey } = {}) {
    const headers = {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (method !== 'GET') {
      if (!idempotencyKey) throw new Error('idempotency_key_required');
      headers['Idempotency-Key'] = idempotencyKey;
    }
    const response = await fetchImpl(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch { data = { raw: text }; }
    }
    if (!response.ok) {
      const error = new Error(data?.error?.message || `Wire ${response.status}`);
      error.status = response.status;
      error.code = data?.error?.code || 'wire_error';
      error.details = data;
      throw error;
    }
    return data;
  }

  return {
    createIntent({ amount, description, metadata, idempotencyKey }) {
      return request('POST', '/v1/payment_intents', {
        idempotencyKey,
        body: {
          amount,
          currency: 'MNT',
          description,
          metadata,
        },
      });
    },
    confirmIntent(id, { returnUrl, idempotencyKey }) {
      return request('POST', `/v1/payment_intents/${encodeURIComponent(id)}/confirm`, {
        idempotencyKey,
        body: returnUrl ? { return_url: returnUrl } : {},
      });
    },
    getIntent(id) {
      return request('GET', `/v1/payment_intents/${encodeURIComponent(id)}`);
    },
  };
}

export function presentNextAction(nextAction) {
  if (!nextAction || typeof nextAction !== 'object') {
    return { type: 'pending', imageUrl: null, qrText: null, deeplinks: [], redirectUrl: null };
  }
  const qr = nextAction.qr || {};
  const deeplinks = []
    .concat(qr.deeplinks || [], nextAction.deeplinks || [])
    .map((item) => ({
      name: String(item?.name || 'Банкны апп'),
      url: String(item?.link || item?.url || ''),
    }))
    .filter((item) => /^https?:\/\//i.test(item.url) || /^[a-z][a-z0-9+.-]*:\/\//i.test(item.url));
  const redirectUrl = nextAction.redirect_to_url?.url || (nextAction.type === 'redirect_to_url' ? nextAction.url : null) || null;
  return {
    type: nextAction.type || 'pending',
    imageUrl: qr.image_url || null,
    qrText: qr.text || null,
    deeplinks,
    redirectUrl: typeof redirectUrl === 'string' ? redirectUrl : null,
  };
}
