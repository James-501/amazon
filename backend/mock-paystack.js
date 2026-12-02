// ---------- A pretend Paystack, so you can test payments without an account or real money ----------
// 1) Terminal A:  node backend/mock-paystack.js
// 2) Terminal B:  PAYSTACK_SECRET_KEY=sk_test_mock PAYSTACK_BASE_URL=http://localhost:4010 node backend/server.js
// Mobile Money test numbers: ends in 0 = fails, ends in 1 = asks for an OTP (use 123456), anything else = approved after 6 seconds.
const http = require('http');
const PORT = 4010;
const payments = {};
const json = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
const body = (req) => new Promise((ok) => { let s = ''; req.on('data', (c) => (s += c)); req.on('end', () => ok(s ? JSON.parse(s) : {})); });

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  // The pretend card page
  if (req.method === 'GET' && url.pathname.startsWith('/pay/')) {
    const ref = url.pathname.split('/')[2], p = payments[ref];
    if (!p) { res.writeHead(404); return res.end('Unknown'); }
    if (url.searchParams.get('result')) { p.status = url.searchParams.get('result'); res.writeHead(302, { Location: `${p.callback}?reference=${ref}&trxref=${ref}` }); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(`<body style="font-family:sans-serif;text-align:center;padding:60px"><h2>Pretend Paystack card page</h2><p>Amount: GHS ${(p.amount / 100).toFixed(2)}</p>
      <p><a href="?result=success"><button style="padding:12px 24px">Pay (success)</button></a> <a href="?result=failed"><button style="padding:12px 24px">Fail</button></a></p></body>`);
  }
  if (req.headers.authorization !== 'Bearer sk_test_mock') return json(res, 401, { status: false, message: 'Invalid key' });
  if (req.method === 'GET' && url.pathname === '/balance') return json(res, 200, { status: true, data: [] });
  if (req.method === 'POST' && url.pathname === '/transaction/initialize') {
    const b = await body(req);
    payments[b.reference] = { amount: b.amount, status: 'abandoned', callback: b.callback_url, currency: b.currency, channel: 'card' };
    return json(res, 200, { status: true, data: { authorization_url: `http://localhost:${PORT}/pay/${b.reference}`, reference: b.reference } });
  }
  if (req.method === 'POST' && url.pathname === '/charge') {
    const b = await body(req), phone = String(b.mobile_money.phone), last = phone.slice(-1);
    console.log('charge provider:', b.mobile_money.provider, 'phone:', phone);
    payments[b.reference] = { amount: b.amount, currency: b.currency, channel: 'mobile_money', status: 'pending', startedAt: Date.now(), needsOtp: last === '1', failNow: last === '0' };
    if (phone === '0551234987') payments[b.reference].startedAt = Date.now() - 5000; // Paystack's official test number: approved quickly
    if (last === '0') { payments[b.reference].status = 'failed'; return json(res, 200, { status: true, data: { status: 'failed', reference: b.reference, message: 'Insufficient funds' } }); }
    if (last === '1') return json(res, 200, { status: true, data: { status: 'send_otp', reference: b.reference, display_text: 'Enter the code sent to your phone' } });
    return json(res, 200, { status: true, data: { status: 'pay_offline', reference: b.reference, display_text: 'Approve the prompt on your phone' } });
  }
  if (req.method === 'POST' && url.pathname === '/charge/submit_otp') {
    const b = await body(req), p = payments[b.reference];
    if (!p || b.otp !== '123456') return json(res, 400, { status: false, message: 'Wrong code' });
    p.needsOtp = false; p.startedAt = Date.now();
    return json(res, 200, { status: true, data: { status: 'pay_offline', reference: b.reference, display_text: 'Approve the prompt on your phone' } });
  }
  if (req.method === 'GET' && url.pathname.startsWith('/transaction/verify/')) {
    const ref = decodeURIComponent(url.pathname.split('/').pop()), p = payments[ref];
    if (!p) return json(res, 404, { status: false, message: 'Transaction not found' });
    if (p.channel === 'mobile_money' && p.status === 'pending' && !p.needsOtp && Date.now() - p.startedAt > 6000) p.status = 'success';
    return json(res, 200, { status: true, data: { status: p.status, amount: p.amount, currency: p.currency, channel: p.channel, gateway_response: p.status === 'success' ? 'Approved' : 'Pending', paid_at: new Date().toISOString() } });
  }
  json(res, 404, { status: false, message: 'Not found' });
}).listen(PORT, () => console.log(`Pretend Paystack on http://localhost:${PORT} (key: sk_test_mock)`));
