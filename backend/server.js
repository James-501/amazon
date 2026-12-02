// ---------- Amazon Shop server: serves the website and the secure payment API ----------
// Start it with:  node backend/server.js     (needs Node 18 or newer, nothing to install)
// This server needs Node.js 18 or newer (it uses the built-in fetch)
if (typeof fetch !== 'function' || typeof AbortSignal.timeout !== 'function') {
  console.error('\nThis server needs Node.js 18 or newer. You have ' + process.version + '. Download the newest LTS from https://nodejs.org and try again.\n');
  process.exit(1);
}
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('./config');
const paystack = require('./paystack');

const ROOT = path.resolve(__dirname, '..');                  // the website folder
const PORT = Number(process.env.PORT || config.PORT || 3000);
const LEDGER = path.join(__dirname, 'data', 'payments.json'); // every payment that went through this server
const CURRENCY = config.CURRENCY || 'GHS';
const METHODS = { card: true, momo: true, cod: true, ...(config.METHODS || {}) };
// DISABLE_METHODS=card,momo turns methods off without editing config.js
(process.env.DISABLE_METHODS || '').split(',').filter(Boolean).forEach((m) => { METHODS[m.trim()] = false; });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
// Mobile Money networks, as Paystack names them
const PROVIDERS = { 'MTN MoMo': 'mtn', 'Telecel Cash': 'vod', 'AirtelTigo Money': 'atl' };

// ---------- The ledger (a small JSON file) ----------
function readLedger() { try { return JSON.parse(fs.readFileSync(LEDGER, 'utf8')); } catch (e) { return {}; } }
function saveLedger(ledger) { fs.mkdirSync(path.dirname(LEDGER), { recursive: true }); fs.writeFileSync(LEDGER, JSON.stringify(ledger, null, 2)); }
function record(reference, fields) {
  const ledger = readLedger();
  ledger[reference] = { ...(ledger[reference] || { reference, createdAt: new Date().toISOString() }), ...fields, updatedAt: new Date().toISOString() };
  saveLedger(ledger);
  return ledger[reference];
}

// ---------- Small helpers ----------
const send = (res, status, body, headers = {}) => { res.writeHead(status, { 'Content-Type': 'application/json', ...headers }); res.end(JSON.stringify(body)); };
const fail = (res, status, error) => send(res, status, { ok: false, error });
function readBody(req, limit = 100000) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; if (raw.length > limit) { reject(new Error('Request too large')); req.destroy(); } });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}
const newReference = () => `AS-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || ''));
// Paystack wants a local number such as 0551234987
function localPhone(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  return d.startsWith('233') && d.length === 12 ? '0' + d.slice(3) : d;
}
// Websites allowed to call this server from another address (for example VS Code Live Server)
function originAllowed(origin) {
  if (!origin) return false;
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) || (config.ALLOWED_ORIGINS || []).includes(origin);
}
const publicOrigin = (req) => config.PUBLIC_URL || `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}`;
// A simple limit on how often one visitor may call the API
const hits = new Map();
function tooMany(req) {
  const key = req.socket.remoteAddress, now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < 60000);
  recent.push(now); hits.set(key, recent);
  return recent.length > 120;
}

// ---------- The payment API ----------
async function api(req, res, url) {
  const route = `${req.method} ${url.pathname}`;
  const online = paystack.mode() !== 'off';

  // What the website may offer the customer
  if (route === 'GET /api/payments/config') {
    return send(res, 200, { ok: true, online, mode: paystack.mode(), currency: CURRENCY, methods: METHODS });
  }
  if (route === 'GET /api/health') return send(res, 200, { ok: true });

  // Tells the admin exactly what is wrong when payments do not work
  if (route === 'GET /api/payments/diagnose') {
    if (!online) return send(res, 200, { ok: true, keySet: false, mode: 'off', methods: METHODS });
    try { await paystack.balance(); return send(res, 200, { ok: true, keySet: true, mode: paystack.mode(), keyAccepted: true, reachable: true, methods: METHODS }); }
    catch (error) {
      const rejected = error.status === 401 || error.status === 403;
      return send(res, 200, { ok: true, keySet: true, mode: paystack.mode(), keyAccepted: rejected ? false : null, reachable: !!error.status, error: error.message, methods: METHODS });
    }
  }

  // Paystack calls this when a payment succeeds (set it under Settings > API Keys & Webhooks)
  if (route === 'POST /api/payments/webhook') {
    const raw = await readBody(req);
    const sign = crypto.createHmac('sha512', paystack.secretKey()).update(raw).digest('hex');
    if (!paystack.secretKey() || sign !== req.headers['x-paystack-signature']) return fail(res, 401, 'Bad signature');
    const event = JSON.parse(raw);
    const ref = event.data && event.data.reference;
    if (ref && readLedger()[ref]) record(ref, { status: event.event === 'charge.success' ? 'success' : readLedger()[ref].status, webhook: event.event });
    return send(res, 200, { ok: true });
  }

  if (!url.pathname.startsWith('/api/payments/')) return fail(res, 404, 'Not found');
  if (!online) return fail(res, 503, 'Online payments are not set up yet. Paste your Paystack secret key in backend/config.js.');
  const body = req.method === 'POST' ? JSON.parse((await readBody(req)) || '{}') : {};

  // Visa / Mastercard: Paystack's secure card page
  if (route === 'POST /api/payments/card/initialize') {
    if (!METHODS.card) return fail(res, 409, 'Card payment is unavailable right now.');
    const amount = Number(body.amountCents);
    if (!emailOk(body.email) || !Number.isInteger(amount) || amount < 100) return fail(res, 400, 'Invalid email or amount.');
    const origin = originAllowed(body.returnOrigin) ? body.returnOrigin : publicOrigin(req);
    const reference = newReference();
    const data = await paystack.initialize({ email: body.email, amount, currency: CURRENCY, reference, channels: ['card'], callback_url: `${origin}/payment.html`, metadata: { customer: String(body.name || '').slice(0, 80), phone: String(body.phone || '').slice(0, 30) } });
    const ref = data.reference || reference;   // use the reference Paystack reports
    record(ref, { email: body.email, amountCents: amount, channel: 'card', status: 'pending' });
    return send(res, 200, { ok: true, reference: ref, authorizationUrl: data.authorization_url });
  }

  // Mobile Money: the customer's network sends a PIN prompt to their phone
  if (route === 'POST /api/payments/momo/charge') {
    if (!METHODS.momo) return fail(res, 409, 'Mobile Money is unavailable right now.');
    const amount = Number(body.amountCents), provider = PROVIDERS[body.network];
    const phone = localPhone(body.phone);
    if (!emailOk(body.email) || !Number.isInteger(amount) || amount < 100 || !provider || phone.length < 9) return fail(res, 400, 'Invalid details.');
    const reference = newReference();
    const data = await paystack.charge({ email: body.email, amount, currency: CURRENCY, reference, mobile_money: { phone, provider }, metadata: { customer: String(body.name || '').slice(0, 80) } });
    const ref = data.reference || reference;
    record(ref, { email: body.email, amountCents: amount, channel: 'momo', network: body.network, status: data.status === 'success' ? 'success' : 'pending' });
    return send(res, 200, { ok: true, reference: ref, status: data.status, message: data.display_text || data.message || '' });
  }
  if (route === 'POST /api/payments/momo/otp') {
    if (!readLedger()[body.reference]) return fail(res, 404, 'Unknown payment.');
    const data = await paystack.submitOtp({ otp: String(body.otp || ''), reference: body.reference });
    return send(res, 200, { ok: true, reference: body.reference, status: data.status, message: data.display_text || data.message || '' });
  }

  // The website asks us whether a payment really succeeded. Only the server can know: it asks Paystack with the secret key.
  if (route === 'GET /api/payments/verify') {
    const reference = url.searchParams.get('reference');
    const known = readLedger()[reference];
    if (!known) return fail(res, 404, 'Unknown payment.');
    const data = await paystack.verify(reference);
    let status = data.status;                                   // success | failed | abandoned | pending ...
    if (status === 'success' && (data.amount !== known.amountCents || (data.currency && data.currency !== CURRENCY))) status = 'mismatch';
    record(reference, { status, gateway: data.gateway_response || '' });
    return send(res, 200, { ok: true, reference, status, amountCents: data.amount, channel: data.channel, paidAt: data.paid_at || null, message: data.gateway_response || '' });
  }
  return fail(res, 404, 'Not found');
}

// ---------- Serving the website files ----------
function serveFile(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/amazon.html';
  const file = path.normalize(path.join(ROOT, rel));
  const inside = file.startsWith(ROOT + path.sep);
  const hidden = /(^|[\\/])(backend|node_modules|\.[^\\/]*)([\\/]|$)/.test(path.relative(ROOT, file)); // never serve the backend folder, keys or dotfiles
  if (!inside || hidden) { res.writeHead(404); return res.end('Not found'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const origin = req.headers.origin;
  if (url.pathname.startsWith('/api/')) {
    if (originAllowed(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS'); res.setHeader('Vary', 'Origin'); }
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    if (tooMany(req)) return fail(res, 429, 'Too many requests. Please wait a moment.');
    try { return await api(req, res, url); }
    catch (error) { console.error('API error:', error.message); return fail(res, error.status && error.status < 500 ? 400 : 502, error.message || 'Something went wrong.'); }
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  serveFile(req, res, url);
});

server.listen(PORT, () => {
  const m = paystack.mode();
  console.log(`\nAmazon Shop is running:  http://localhost:${PORT}`);
  console.log(m === 'off' ? 'Payments: OFF (paste your Paystack secret key in backend/config.js)' : `Payments: key found (${m} mode). Checking it with Paystack...`);
  if (m !== 'off') {
    paystack.balance()
      .then(() => console.log('Payments: ON. Paystack accepted your key.'))
      .catch((error) => console.log(error.status ? `Payments: Paystack did NOT accept the key (${error.message}). Check you pasted the SECRET key (sk_...), with no spaces.` : 'Payments: could not reach Paystack from this computer. Check your internet connection.'));
  }
});
