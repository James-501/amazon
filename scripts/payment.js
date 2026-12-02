// ---------- Payment page ----------
// Delivery details, a choice of payment method and the order summary.
// Visa/Mastercard and Mobile Money are paid through the shop server (backend/server.js) and Paystack.
// The customer can change the payment method at any time, also in the middle of a payment.
import { cart } from '../data/cart.js';
import { getProduct } from '../data/products.js';
import { currentUser, ADMIN_WHATSAPP, ADMIN_EMAIL } from '../data/auth.js';
import { placeOrder, saveOrders } from '../data/orders.js';
import { calculatePaymentTotals } from './checkout/paymentSummary.js';
import { formatPrice } from './utils/money.js';
import { confirmDialog, toast } from './utils/dialog.js';
import { api } from './utils/api.js';
import { PAYSTACK_PUBLIC_KEY } from '../data/config.js';
import { initHeader } from './shared/header.js';
if (!currentUser()) location.href = 'login.html?next=payment.html';
initHeader();

const root = document.querySelector('.js-pay');
const user = currentUser();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dg = (s) => String(s || '').replace(/\D/g, '');

const NETS = [['MTN MoMo', 'MTN', '#ffcc00'], ['Telecel Cash', 'Telecel', '#e60000'], ['AirtelTigo Money', 'AirtelTigo', '#0057b8']];
const METHODS = [['momo', '📱', 'Mobile Money', 'MTN · Telecel · AirtelTigo'], ['card', '💳', 'Visa / Mastercard', 'Pay by card'], ['cod', '💵', 'Cash on delivery', 'Pay when it arrives']];
const label = (m) => METHODS.find((x) => x[0] === m)[2];

// What the shop server says is available (filled in at the start)
const PAY = { up: false, online: false, mode: 'off', methods: { card: true, momo: true, cod: true } };
// ready = cash | online = instant through the shop server | browser = instant through Paystack's pop-up window
// manual = pay by hand | unavailable = switched off
function avail(m) {
  if (m === 'cod') return PAY.methods.cod === false ? 'unavailable' : 'ready';
  if (PAY.methods[m] === false) return 'unavailable';
  if (PAY.up && PAY.online && !S.useBrowser) return 'online';
  if (PAYSTACK_PUBLIC_KEY) return 'browser';
  return 'manual';
}
const instant = (mode) => mode === 'online' || mode === 'browser';
const firstAvailable = (except) => METHODS.map((m) => m[0]).find((m) => m !== except && avail(m) !== 'unavailable');

// A link from the footer or Help Center can choose the method and network (payment.html?method=momo&network=MTN%20MoMo)
const link = new URLSearchParams(location.search);
const startMethod = ['momo', 'card', 'cod'].includes(link.get('method')) ? link.get('method') : 'momo';
const startNetwork = ['MTN MoMo', 'Telecel Cash', 'AirtelTigo Money'].includes(link.get('network')) ? link.get('network') : 'MTN MoMo';
// phase: form (choosing) | busy (asking the server) | waiting (approve on phone) | otp | confirming | failed
const S = { useBrowser: false, method: startMethod, f: { name: user?.name || '', phone: user?.phone || '', network: startNetwork }, phase: 'form', busy: false, msg: '', reason: '', ref: null, pollTimer: null, done: null };
const v = (k) => esc(S.f[k] || '');
// Paystack needs an email. Guests have none, so receipts go to the shop owner.
const payEmail = () => (user.email.endsWith('.local') ? ADMIN_EMAIL : user.email);

function validate() {
  const f = S.f;
  if (!f.name?.trim()) return 'Enter your full name.';
  if (dg(f.phone).length < 9) return 'Enter a valid phone number.';
  if (!f.address?.trim()) return 'Enter your delivery address.';
  if (S.method === 'momo' && avail('momo') !== 'browser' && dg(f.momo).length < 9) return 'Enter your Mobile Money number.';
  return '';
}
function buttonLabel(t) {
  const total = formatPrice(t.totalCents), net = NETS.find((n) => n[0] === S.f.network)[1], mode = avail(S.method);
  if (S.busy) return '⏳ Please wait…';
  if (S.method === 'cod') return `✅ Place order · pay ${total} on delivery`;
  if (mode === 'manual') return '✅ Place order and pay manually';
  if (mode === 'browser') return S.method === 'momo' ? `📲 Pay ${total} with Mobile Money` : `🔒 Pay ${total} by card`;
  return S.method === 'momo' ? `📲 Pay ${total} with ${net} MoMo` : `🔒 Pay ${total} by card`;
}

// A short line saying how Paystack is connected (or why it is not)
function connNote() {
  const how = avail('card');
  const live = PAY.mode === 'live' || (!PAY.up && PAYSTACK_PUBLIC_KEY.startsWith('pk_live'));
  if (how === 'online') return live ? '' : `<p class="conn ok">🔌 Connected to Paystack through the shop server (${PAY.mode} mode)</p>`;
  if (how === 'browser') return live ? '' : `<p class="conn ok">🔌 Connected to Paystack through its pop-up window (test mode). Start the shop server for safer, confirmed payments.</p>`;
  if (how === 'manual') return '<p class="conn bad">⚠️ Instant payments are not connected yet: no Paystack key is set. Customers can still order and pay by hand.</p>';
  return '';
}

// While you are using Paystack's test keys, show the official test details (no real money moves)
function testNote(kind, mode) {
  if (PAY.mode !== 'test' || !instant(mode)) return '';
  return kind === 'momo'
    ? '<div class="notice">🧪 <b>Test mode:</b> no real money moves and real phones get no prompt. Use the test number <b>055 123 498 7</b> with MTN. <button type="button" class="link" data-act="testnum">Fill it in</button></div>'
    : '<div class="notice">🧪 <b>Test mode:</b> use card <b>4084 0840 8408 4081</b>, CVV <b>408</b>, any future expiry, PIN <b>0000</b>, code <b>123456</b>.</div>';
}

// ---------- Screens inside the "Payment method" panel ----------
function methodBox() {
  const mode = avail(S.method);
  if (mode === 'unavailable') return `<p style="margin:0">⚠️ <b>${label(S.method)}</b> is not available right now. Please choose another payment method above.</p>`;
  if (S.method === 'momo' && mode === 'browser') return `${testNote('momo', mode)}<p style="margin:0">🔒 A secure Paystack window opens. Choose your network, enter your Mobile Money number there and approve with your PIN.</p>`;
  if (S.method === 'momo') {
    return `<label>Choose your network</label><div class="tiles">${NETS.map(([n, s, c]) => `<button type="button" class="tile net ${S.f.network === n ? 'on' : ''}" style="--c:${c}" data-n="${n}"><span class="dot" style="background:${c}"></span><b>${s}</b></button>`).join('')}</div>
      <label>Mobile Money number</label><input data-k="momo" inputmode="tel" autocomplete="tel" placeholder="e.g. 024 000 0000" value="${v('momo')}">
      ${testNote('momo', mode)}
      <p class="mut" style="margin:0">${mode === 'online' ? 'After you tap pay, your network sends a prompt to this number. Enter your MoMo PIN on your phone to approve the payment.' : 'Instant payment isn’t switched on yet. Place the order and we’ll show you where to send the Mobile Money.'}</p>`;
  }
  if (S.method === 'card') return `${testNote('card', mode)}<p style="margin:0">${mode === 'browser' ? '🔒 A secure Paystack window opens to enter your Visa or Mastercard. We never see or store your card details.' : mode === 'online' ? '🔒 You’ll go to Paystack’s secure page to enter your Visa or Mastercard, then come straight back here. We never see or store your card details.' : 'Instant card payment isn’t switched on yet. Place the order and we’ll contact you to complete the payment.'}</p>`;
  return '<p style="margin:0">💵 Pay in cash or Mobile Money to the delivery person when your order arrives.</p>';
}
// The other ways to pay, shown when something goes wrong
const alternatives = (except) => METHODS.filter((m) => m[0] !== except && avail(m[0]) !== 'unavailable')
  .map((m) => `<button type="button" class="btn" data-act="switch" data-m="${m[0]}">${m[1]} ${m[2]}</button>`).join(' ');

function statusBox(t) {
  const total = formatPrice(t.totalCents);
  if (S.phase === 'waiting') {
    return `<div class="pstat wait"><div class="spin"></div><div><b>Check your phone</b><p>${esc(S.msg || `Enter your ${S.f.network} PIN to approve ${total}.`)}</p><p class="mut">We’ll continue automatically as soon as it is approved.</p></div></div>
      <div class="pact"><button type="button" class="btn" data-act="resend">🔁 Send the prompt again</button><button type="button" class="btn" data-act="change">← Choose a different payment method</button></div>`;
  }
  if (S.phase === 'otp') {
    return `<div class="pstat wait"><div><b>Enter the code from your network</b><p>${esc(S.msg || 'Type the code you received.')}</p>
      <input data-k="otp" inputmode="numeric" placeholder="Code" value="${v('otp')}" style="max-width:240px"><div class="err">${esc(S.reason)}</div></div></div>
      <div class="pact"><button type="button" class="btn btn-p" data-act="otp">Submit code</button><button type="button" class="btn" data-act="change">← Choose a different payment method</button></div>`;
  }
  if (S.phase === 'confirming') return '<div class="pstat wait"><div class="spin"></div><div><b>Confirming your payment…</b><p class="mut">Please don’t close this page.</p></div></div>';
  // failed
  const alt = alternatives(S.method);
  return `<div class="pstat bad"><div class="ic-bad">!</div><div><b>The payment didn’t go through</b><p>${esc(S.reason || 'Something went wrong.')}</p><p class="mut">No order was placed and you have not been charged here. If money left your account, contact us on WhatsApp.</p></div></div>
    <div class="pact"><button type="button" class="btn btn-p" data-act="retry">🔁 Try ${esc(label(S.method))} again</button>${PAYSTACK_PUBLIC_KEY && PAY.up && PAY.online && !S.useBrowser && S.method !== 'cod' ? '<button type="button" class="btn" data-act="browser">🪟 Use Paystack’s secure window instead</button>' : ''}</div>
    ${alt ? `<p class="mut" style="margin:10px 0 6px">Or pay another way:</p><div class="pact">${alt}</div>` : ''}`;
}

function draw() {
  if (S.done) return success();
  if (!cart.length) { root.innerHTML = '<div class="panel"><h3>💳 Payment</h3><p>Your cart is empty.</p><a href="amazon.html"><button class="btn btn-p">Continue shopping</button></a></div>'; return; }
  const t = calculatePaymentTotals(), msg = validate(), inForm = S.phase === 'form' || S.phase === 'busy';
  const badge = (m) => ({ online: '<em class="mt ok">Instant</em>', browser: '<em class="mt ok">Instant</em>', manual: '<em class="mt">Manual</em>', unavailable: '<em class="mt bad">Unavailable</em>' }[avail(m)] || '');
  root.innerHTML = `<div class="banner"><h2>💳 Secure payment</h2><p>Tell us where to deliver and how you’d like to pay. You can change the payment method at any time.</p></div><div class="pay-grid"><div>
    <div class="panel"><h3><span class="step">1</span> 🚚 Delivery details</h3><div class="fg"><div><label>Full name</label><input data-k="name" autocomplete="name" value="${v('name')}"></div><div><label>Phone / WhatsApp</label><input data-k="phone" autocomplete="tel" value="${v('phone')}"></div></div>
      <label>Delivery address</label><input data-k="address" autocomplete="street-address" placeholder="House number, street, town" value="${v('address')}" style="margin-bottom:0"></div>
    <div class="panel js-methods"><h3><span class="step">2</span> 💰 Payment method</h3>
      ${S.notice ? `<div class="notice">${esc(S.notice)}</div>` : ''}
      ${connNote()}
      <div class="tiles">${METHODS.map(([m, i, l, s]) => `<button type="button" class="tile ${S.method === m ? 'on' : ''} ${avail(m) === 'unavailable' ? 'off' : ''}" data-m="${m}"><span class="ic">${i}</span><b>${l}</b><small>${s}</small>${badge(m)}</button>`).join('')}</div>
      ${inForm ? `<div class="mbox">${methodBox()}</div>
        <button class="paybtn js-pay-now" style="margin-top:14px" ${msg || S.busy || avail(S.method) === 'unavailable' ? 'disabled' : ''}>${buttonLabel(t)}</button>
        <p class="js-hint ${msg ? 'mut' : 'ok'}" style="margin:8px 0 0">${esc(S.msg || msg || 'All set. Tap the button to continue.')}</p>` : `<div class="mbox">${statusBox(t)}</div>`}</div></div>
    <div class="panel sum"><h3>🧾 Order summary</h3>${cart.map((c) => { const p = getProduct(c.productId); return `<div class="line"><img src="${esc(p.image)}" alt=""><div class="n">${esc(p.name)}<br><span class="mut">Qty ${c.quantity}</span></div><b>${formatPrice(p.priceCents * c.quantity)}</b></div>`; }).join('')}
      <div class="row"><span>Items</span><span>${formatPrice(t.productPriceCents)}</span></div><div class="row"><span>Shipping</span><span>${formatPrice(t.shippingPriceCents)}</span></div><div class="row"><span>Tax</span><span>${formatPrice(t.taxCents)}</span></div>
      <div class="row tot"><span>Total</span><span>${formatPrice(t.totalCents)}</span></div><p class="mut" style="margin:10px 0 0">🔒 Secure checkout · 📦 Track every step under My orders</p></div></div>`;
}
// Typing updates the hint and button without redrawing the page
function refresh() {
  const b = root.querySelector('.js-pay-now'), h = root.querySelector('.js-hint');
  if (!b) return;
  const m = validate();
  b.disabled = !!m || S.busy || avail(S.method) === 'unavailable'; h.textContent = m || 'All set. Tap the button to continue.'; h.className = 'js-hint ' + (m ? 'mut' : 'ok');
}

// ---------- Placing the order (after a payment was verified, or for cash / manual payment) ----------
function finish(ref, verified = true) {
  const t = calculatePaymentTotals(), f = S.f;
  const base = { momo: { method: `Mobile Money (${f.network})`, detail: dg(f.momo) ? `…${dg(f.momo).slice(-4)}` : '' }, card: { method: 'Card (Visa / Mastercard)', detail: '' }, cod: { method: 'Cash on delivery', detail: '' } }[S.method];
  const payment = { key: S.method, ...base, status: ref ? 'paid' : 'pending', reference: ref || null, verified: !!ref && verified, browserPaid: !!ref && !verified };
  if (ref) payment.detail = `${payment.detail} ref ${ref}`.trim();
  S.done = placeOrder(t.totalCents, { name: f.name.trim(), phone: f.phone.trim(), address: f.address.trim(), payment });
  if (ref) { S.done.history[0].note = `Payment received (ref ${ref})`; S.done.payment.paidAt = new Date().toISOString(); saveOrders(); }
  sessionStorage.removeItem('as_pending');
  draw();
}
const stopPolling = () => { clearTimeout(S.pollTimer); S.pollTimer = null; S.ref = null; };
function failed(reason) { stopPolling(); S.phase = 'failed'; S.busy = false; S.reason = reason; draw(); }
// The server confirmed the payment with Paystack. Check the amount once more, then place the order.
function paid(ref, result, verified = true) {
  if (result.amountCents !== calculatePaymentTotals().totalCents) return failed('The amount paid does not match your order total. Please contact us.');
  stopPolling(); finish(ref, verified);
}
const reasonOf = (r) => (r.message && r.message !== 'Pending' ? r.message : ({ failed: 'The payment was declined.', abandoned: 'The payment was not completed.', reversed: 'The payment was reversed.', mismatch: 'The amount paid did not match.' }[r.status] || 'The payment could not be completed.'));

// Keeps asking the server until the customer approves, declines or time runs out
async function poll(ref, attempt = 0) {
  if (S.ref !== ref) return;                                   // the customer changed their mind
  const r = await api(`/api/payments/verify?reference=${encodeURIComponent(ref)}`);
  if (S.ref !== ref) return;
  if (r.ok && r.status === 'success') return paid(ref, r);
  if (r.ok && ['failed', 'reversed', 'mismatch'].includes(r.status)) return failed(reasonOf(r));
  if (attempt >= 45) return failed('We did not get an answer from your phone in time.');
  S.pollTimer = setTimeout(() => poll(ref, attempt + 1), 4000);
}

// ---------- Mobile Money: the network sends a PIN prompt to the phone ----------
async function startMomo() {
  const t = calculatePaymentTotals();
  S.busy = true; S.phase = 'busy'; S.msg = 'Sending the prompt to your phone…'; draw();
  const r = await api('/api/payments/momo/charge', { method: 'POST', body: { email: payEmail(), amountCents: t.totalCents, network: S.f.network, phone: S.f.momo, name: S.f.name } });
  S.busy = false;
  if (r.unreachable) return failed('The payment server could not be reached. Choose another way to pay, or try again in a moment.');
  if (!r.ok) return failed(r.error || 'Mobile Money is not available right now.');
  S.ref = r.reference; S.msg = r.message || ''; S.reason = '';
  if (r.status === 'success') return paid(r.reference, { amountCents: t.totalCents });
  if (r.status === 'failed') return failed(r.message || 'The payment was declined.');
  if (r.status === 'send_otp') { S.phase = 'otp'; return draw(); }
  S.phase = 'waiting'; draw(); poll(r.reference);
}
async function sendOtp() {
  const code = String(S.f.otp || '').trim();
  if (!code) { S.reason = 'Type the code first.'; return draw(); }
  S.busy = true; const r = await api('/api/payments/momo/otp', { method: 'POST', body: { reference: S.ref, otp: code } }); S.busy = false;
  if (!r.ok) { S.reason = r.error || 'That code was not accepted.'; return draw(); }
  S.reason = ''; S.msg = r.message || ''; S.phase = 'waiting'; draw(); poll(S.ref);
}

// ---------- Card: Paystack's secure page, then back here ----------
async function startCard() {
  const t = calculatePaymentTotals();
  S.busy = true; S.phase = 'busy'; S.msg = 'Opening the secure card page…'; draw();
  const r = await api('/api/payments/card/initialize', { method: 'POST', body: { email: payEmail(), amountCents: t.totalCents, name: S.f.name, phone: S.f.phone, returnOrigin: location.origin } });
  if (r.unreachable) return failed('The payment server could not be reached. Choose another way to pay, or try again in a moment.');
  if (!r.ok) return failed(r.error || 'Card payment is not available right now.');
  // Remember what was typed, because the browser leaves this page for a moment
  sessionStorage.setItem('as_pending', JSON.stringify({ f: S.f, method: 'card', ref: r.reference }));
  location.href = r.authorizationUrl;
}
// Back from Paystack's card page: ask the server whether the payment really succeeded
async function confirmReturn(ref, tries = 0) {
  const r = await api(`/api/payments/verify?reference=${encodeURIComponent(ref)}`);
  if (r.ok && r.status === 'success') return paid(ref, r);
  if (r.ok && ['pending', 'ongoing', 'processing'].includes(r.status) && tries < 5) return setTimeout(() => confirmReturn(ref, tries + 1), 2000);
  failed(r.unreachable ? 'We could not reach the payment server to confirm your payment.' : reasonOf(r));
}

// ---------- Paystack's pop-up window (works without the shop server) ----------
function loadScript(src) {
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => no(new Error('load'));
    document.head.append(s);
  });
}
async function startBrowserPay() {
  const t = calculatePaymentTotals();
  S.busy = true; S.phase = 'busy'; S.msg = 'Opening Paystack…'; draw();
  const channel = S.method === 'momo' ? 'mobile_money' : 'card';
  const base = { key: PAYSTACK_PUBLIC_KEY, email: payEmail(), amount: t.totalCents, currency: 'GHS', channels: [channel], metadata: { customer: S.f.name, phone: S.f.phone } };
  let finished = false;
  const success = (tx) => { finished = true; if (tx && tx.status && tx.status !== 'success') return failed('The payment was not successful.'); paid(tx.reference, { amountCents: t.totalCents }, false); };
  const closed = () => { if (!finished) failed('The Paystack window was closed before the payment finished.'); };
  try {
    try {
      await loadScript('https://js.paystack.co/v2/inline.js');                         // the current pop-up
      new window.PaystackPop().newTransaction({ ...base, onSuccess: success, onCancel: closed, onError: (e) => failed((e && e.message) || 'Paystack could not start the payment.') });
    } catch (newWayFailed) {
      await loadScript('https://js.paystack.co/v1/inline.js');                         // older pop-up, as a back-up
      window.PaystackPop.setup({ ...base, ref: 'AS-' + Date.now(), callback: success, onClose: closed }).openIframe();
    }
  } catch (error) { failed('Could not load Paystack. Check your internet connection and try again.'); }
}

// ---------- Changing your mind ----------
function switchMethod(m) {
  stopPolling();
  S.method = m; S.phase = 'form'; S.busy = false; S.msg = ''; S.reason = ''; S.notice = '';
  draw();
}
async function changeMethod(m) {
  // In the middle of a Mobile Money payment: make sure they have not already approved it
  if (S.phase === 'waiting' || S.phase === 'otp') {
    const yes = await confirmDialog({ title: 'Choose a different payment method?', text: 'If you have already approved the payment on your phone, please wait a moment instead. Otherwise it is safe to change.', ok: 'Yes, change it', cancel: 'Keep waiting' });
    if (!yes) return;
  }
  if (m && avail(m) === 'unavailable') return toast('That payment method is not available right now.');
  switchMethod(m || S.method);
  root.querySelector('.js-methods')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function success() {
  const o = S.done, p = o.payment, id = o.id.slice(0, 8);
  const wa = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(`Hello, I placed order ${id} (${formatPrice(o.totalCents)}). Payment: ${p.method}.`)}`;
  const how = p.status === 'paid' ? '✅ Payment received and confirmed. Thank you!' : p.key === 'momo' ? `Send <b>${formatPrice(o.totalCents)}</b> by Mobile Money to <b>+${ADMIN_WHATSAPP}</b> (James Appiah), then share your receipt on WhatsApp.` : p.key === 'card' ? 'We’ll contact you to complete your card payment before shipping.' : 'Pay when your order arrives.';
  const track = `tracking.html?orderId=${o.id}&productId=${o.products[0].productId}`;
  root.innerHTML = `<a class="banner banner-link" href="${track}" title="Track this order"><h2>🎉 Order placed</h2><p>Order ${esc(id)} is now preparing to ship. <u>Track this order →</u></p></a><div class="panel"><h3>✅ What happens next</h3><p>${how}</p>
    <a href="${wa}" target="_blank" rel="noopener"><button class="btn btn-ok">💬 Message us on WhatsApp</button></a> <a href="orders.html"><button class="btn btn-p">📦 Track my order</button></a> <a href="amazon.html"><button class="btn">🛍️ Keep shopping</button></a></div>`;
}

// ---------- Events ----------
root.addEventListener('input', (e) => { const k = e.target.dataset.k; if (k) { S.f[k] = e.target.value; S.msg = ''; refresh(); } });
root.addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) return;
  const act = t.dataset.act;
  if (t.dataset.m && !act) {
    if (t.dataset.m === S.method && S.phase === 'form') return;
    if (avail(t.dataset.m) === 'unavailable') return toast('That payment method is not available right now.');
    return changeMethod(t.dataset.m);
  }
  if (t.dataset.n) { S.f.network = t.dataset.n; draw(); }
  else if (act === 'browser') { S.useBrowser = true; S.phase = 'form'; S.reason = ''; draw(); }
  else if (act === 'testnum') { S.f.network = 'MTN MoMo'; S.f.momo = '0551234987'; draw(); }
  else if (act === 'switch') switchMethod(t.dataset.m);
  else if (act === 'retry') { S.phase = 'form'; S.reason = ''; draw(); }
  else if (act === 'change') changeMethod(null);
  else if (act === 'resend') { stopPolling(); startMomo(); }
  else if (act === 'otp') sendOtp();
  else if (t.classList.contains('js-pay-now')) {
    if (S.busy || validate()) return;
    const mode = avail(S.method);
    if (mode === 'unavailable') return failed(`${label(S.method)} is not available right now.`);
    if (S.method === 'cod' || mode === 'manual') return finish(null);
    if (mode === 'browser') return startBrowserPay();
    S.method === 'momo' ? startMomo() : startCard();
  }
});

// ---------- Start: ask the server what is available, and handle a return from the card page ----------
(async function start() {
  draw();
  const cfg = await api('/api/payments/config');
  PAY.up = !cfg.unreachable; PAY.online = !!cfg.online; PAY.mode = cfg.mode || (PAYSTACK_PUBLIC_KEY.startsWith('pk_live') ? 'live' : PAYSTACK_PUBLIC_KEY ? 'test' : 'off'); if (cfg.methods) PAY.methods = cfg.methods;
  // A link asked for a method that is switched off: pick another and say so
  if (avail(S.method) === 'unavailable') { const wanted = label(S.method); S.method = firstAvailable(S.method) || 'cod'; S.notice = `${wanted} isn’t available right now, so we picked ${label(S.method)}. You can change it below.`; }
  // Coming back from Paystack's card page (?reference=...)
  const back = link.get('reference') || link.get('trxref');
  const pending = JSON.parse(sessionStorage.getItem('as_pending') || 'null');
  if (back) {
    history.replaceState(null, '', 'payment.html');
    if (pending && pending.ref === back) { S.f = pending.f; S.method = 'card'; }
    S.phase = 'confirming'; draw(); return confirmReturn(back);
  }
  draw();
})();
