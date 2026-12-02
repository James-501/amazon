// ---------- Talks to Paystack. The secret key is read here and never leaves the server ----------
const config = require('./config');

const secretKey = () => String(process.env.PAYSTACK_SECRET_KEY || config.PAYSTACK_SECRET_KEY || '').trim();   // spaces pasted by mistake are removed
const baseUrl = () => process.env.PAYSTACK_BASE_URL || config.PAYSTACK_BASE_URL || 'https://api.paystack.co';
// 'off' (no key pasted), 'test' (sk_test_) or 'live' (sk_live_)
const mode = () => (!secretKey() ? 'off' : secretKey().startsWith('sk_live') ? 'live' : 'test');

async function call(method, path, body) {
  const res = await fetch(baseUrl() + path, {
    method,
    headers: { Authorization: `Bearer ${secretKey()}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000)
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.status === false) {
    const error = new Error(json.message || `Paystack answered with status ${res.status}`);
    error.status = res.status;
    throw error;
  }
  return json.data;
}

module.exports = {
  secretKey,
  mode,
  // Card page (Visa and Mastercard): returns { authorization_url, reference }
  initialize: (body) => call('POST', '/transaction/initialize', body),
  // Mobile Money: Paystack sends the PIN prompt to the customer's phone
  charge: (body) => call('POST', '/charge', body),
  submitOtp: (body) => call('POST', '/charge/submit_otp', body),
  balance: () => call('GET', '/balance'),
  verify: (reference) => call('GET', `/transaction/verify/${encodeURIComponent(reference)}`)
};
