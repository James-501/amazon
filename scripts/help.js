// ---------- Help Center: tracking, payments, cancelling and support ----------
import { initHeader } from './shared/header.js';
import { calculateCartQuantity } from '../data/cart.js';
import { contactCards } from './utils/contact.js';
initHeader();
const root = document.querySelector('.js-help');
const params = new URLSearchParams(location.search);

// How an order moves, and what each step means
const STAGES = [
  ['preparing', '📦', 'Preparing to ship', 'We are packing your items.', 'Your order was received and is being packed. You can still cancel it from <b>My orders</b> while it is in this stage.'],
  ['shipping', '🚚', 'Shipping', 'Your package is on its way.', 'Your order has left the store. Open <b>Track package</b> on My orders to see the latest step.'],
  ['delivered', '✅', 'Delivered', 'It reached you.', 'When your order arrives, tap <b>I received this order</b> on My orders. The seller is told straight away.']
];
// Payment methods shown in the footer ("We accept") lead here
const METHODS = [
  { id: 'mtn', icon: '📱', name: 'MTN MoMo', pay: 'method=momo&network=MTN%20MoMo', steps: ['Choose <b>Mobile Money</b> and the <b>MTN</b> tile on the payment page.', 'Type your MTN MoMo number and tap Pay.', 'Approve the prompt on your phone with your MoMo PIN.'] },
  { id: 'telecel', icon: '📱', name: 'Telecel Cash', pay: 'method=momo&network=Telecel%20Cash', steps: ['Choose <b>Mobile Money</b> and the <b>Telecel</b> tile.', 'Type your Telecel Cash number and tap Pay.', 'Approve the prompt on your phone with your PIN.'] },
  { id: 'airteltigo', icon: '📱', name: 'AirtelTigo Money', pay: 'method=momo&network=AirtelTigo%20Money', steps: ['Choose <b>Mobile Money</b> and the <b>AirtelTigo</b> tile.', 'Type your AirtelTigo Money number and tap Pay.', 'Approve the prompt on your phone with your PIN.'] },
  { id: 'visa', icon: '💳', name: 'Visa', pay: 'method=card', steps: ['Choose <b>Card</b> on the payment page.', 'You are taken to Paystack’s secure page to enter your Visa card, then come straight back.', 'We never see or store your card details.'] },
  { id: 'mastercard', icon: '💳', name: 'Mastercard', pay: 'method=card', steps: ['Choose <b>Card</b> on the payment page.', 'You are taken to Paystack’s secure page to enter your Mastercard, then come straight back.', 'We never see or store your card details.'] },
  { id: 'cod', icon: '💵', name: 'Cash on delivery', pay: 'method=cod', steps: ['Choose <b>Cash on delivery</b> on the payment page.', 'Place your order.', 'Pay in cash or Mobile Money when it arrives.'] }
];
const FAQ = [
  ['Can I cancel my order?', 'Yes, while it is still <b>Preparing to ship</b>. Open My orders and tap Cancel order. The items go back in stock.'],
  ['How do I know my payment was received?', 'Instant payments are marked <b>Paid</b> straight away. For manual payments the seller marks the order as paid once the money arrives.'],
  ['How do sizes work?', 'On clothing, tap <b>Size chart</b>, pick your size from the table and add to cart. The size appears on your order.'],
  ['What if my product is out of stock?', 'The card shows <b>Out of stock</b>. Add it to your wishlist (♥) and check back, or message us on WhatsApp.'],
  ['Can I change how I pay in the middle of a payment?', 'Yes. On the payment page tap another method at any time, or use <b>Choose a different payment method</b> if a payment did not go through.'],
  ['I forgot my password. What now?', 'On the sign-in page tap <b>Forgot email or password?</b>, type your email or phone number and follow the steps (the same steps also show you your email if you forgot it). You can also message support.']
];
let stage = 'preparing';
let method = METHODS.find((m) => m.id === params.get('pay')) ? params.get('pay') : null;

function draw() {
  const m = METHODS.find((x) => x.id === method);
  const s = STAGES.find((x) => x[0] === stage);
  const hasCart = calculateCartQuantity() > 0;
  root.innerHTML = `<div class="banner"><h2>🛟 Help Center</h2><p>Find answers about tracking, payments and cancelling.</p></div>
    <nav class="hnav"><a href="#tracking">🚚 Tracking</a><a href="#payment">💳 Payments</a><a href="#cancel">❓ Questions</a><a href="#support">💬 Contact us</a></nav>
    <section id="tracking" class="panel"><h3>🚚 Track your order</h3>
      <div class="hsteps">${STAGES.map(([id, ic, t, d]) => `<button type="button" class="hstep ${stage === id ? 'on' : ''}" data-stage="${id}"><span class="hi">${ic}</span><b>${t}</b><span>${d}</span></button>`).join('')}</div>
      <div class="hdetail">${s[4]}<br><a href="orders.html"><button type="button" class="btn btn-p" style="margin-top:10px">📦 Go to my orders</button></a></div></section>
    <section id="payment" class="panel"><h3>💳 Ways to pay</h3>
      <div class="hpay">${METHODS.map((x) => `<button type="button" class="hstep ${method === x.id ? 'on hl' : ''}" data-pay="${x.id}"><span class="hi">${x.icon}</span><b>${x.name}</b><span>Tap for the steps</span></button>`).join('')}</div>
      ${m ? `<div class="hdetail"><b>How to pay with ${m.name}</b><ol>${m.steps.map((t) => `<li>${t}</li>`).join('')}</ol>
        <a href="${hasCart ? 'payment.html?' + m.pay : 'amazon.html'}"><button type="button" class="btn btn-p">${hasCart ? 'Pay with ' + m.name + ' now' : '🛍️ Start shopping'}</button></a></div>` : '<p class="mut">Tap a payment method to see how it works.</p>'}</section>
    <section id="cancel" class="panel faq"><h3>❓ Common questions</h3>${FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>
    <section id="support" class="panel"><h3>💬 Contact us</h3><p class="mut" style="margin-top:0">Still need help? Reach us in one tap.</p>${contactCards()}</section>`;
}
root.addEventListener('click', (e) => {
  const st = e.target.closest('[data-stage]'), pm = e.target.closest('[data-pay]');
  if (st) { stage = st.dataset.stage; draw(); }
  if (pm) { method = method === pm.dataset.pay ? null : pm.dataset.pay; draw(); }
});
draw();
// Jump to the section asked for in the link (for example help.html?pay=mtn#payment)
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
else if (method) document.querySelector('#payment').scrollIntoView();
