import { getMyOrders, setOrderStatus, confirmReceived, STATUSES } from '../data/orders.js';
import { currentUser } from '../data/auth.js';
import { openExportDialog } from './utils/export.js';
import { getProduct } from '../data/products.js';
import { addToCart } from '../data/cart.js';
import { formatCurrency } from './utils/money.js';
import { formatShortDate } from './utils/date.js';
import { stageBanner, emptyStage, jumpToFirst } from './utils/stage.js';
import { toast, confirmDialog } from './utils/dialog.js';
import { initHeader, renderHeaderCartQuantity } from './shared/header.js';

if (!currentUser()) location.href = 'login.html?next=orders.html';
const orders = getMyOrders();
const BUY_AGAIN_FEEDBACK_MS = 1000;

// ---------- HTML builders ----------
// One product row inside an order (image, details, track button)
function orderProductHTML(order, orderProduct) {
  const product = getProduct(orderProduct.productId);
  if (!product) return ''; // product was removed from the store

  return `
    <div class="product-image-container">
      <a href="amazon.html?product=${product.id}" title="View this product in the shop"><img src="${product.image}" alt="${product.name}"></a>
    </div>

    <div class="product-details">
      <a class="product-name pn-link" href="amazon.html?product=${product.id}" title="View this product in the shop">${product.name}</a>
      <div class="product-delivery-date">
        <span class="meta st-${order.status}">${STATUSES[order.status] || 'Preparing to ship'}</span>
        <span class="meta ${order.payment?.status === 'paid' ? 'paid' : 'due'}">💳 ${order.payment ? order.payment.method + ' · ' + (order.payment.status === 'paid' ? 'Paid' : 'Awaiting payment') : 'No payment info'}</span>
        <span class="meta arr">🚚 Arriving on: ${formatShortDate(orderProduct.estimatedDeliveryTime)}</span>
      </div>
      <div class="product-quantity">
        <span class="meta qty">Quantity: ${orderProduct.quantity}</span>${orderProduct.size ? `<span class="meta size">Size: ${orderProduct.size}</span>` : ''}
      </div>
      <button class="buy-again-button button-primary js-buy-again"
        data-product-id="${product.id}">
        <img class="buy-again-icon" src="images/icons/buy-again.png">
        <span class="buy-again-message">Buy it again</span>
      </button>
    </div>

    <div class="product-actions">
      <a href="tracking.html?orderId=${order.id}&productId=${product.id}">
        <button class="track-package-button button-secondary">
          Track package
        </button>
      </a>
    </div>`;
}

function orderHTML(order) {
  return `
    <div class="order-container">
      <div class="order-header">
        <div class="order-header-left-section">
          <div class="order-date">
            <div class="order-header-label">Order Placed:</div>
            <div>${formatShortDate(order.orderTime)}</div>
          </div>
          <div class="order-total">
            <div class="order-header-label">Total:</div>
            <div>GH₵${formatCurrency(order.totalCents)}</div>
          </div>
        </div>

        <div class="order-header-right-section">
          <div class="order-header-label">Order ID:</div>
          <div>${order.id}</div>
          ${order.status === 'shipped' ? `<button class="js-received" data-id="${order.id}" style="margin-top:8px;padding:8px 14px;border:none;color:#fff;background:linear-gradient(90deg,#15803d,#22c55e);border-radius:8px;cursor:pointer;font-weight:600">✅ I received this order</button>` : order.confirmedByCustomer ? '<div style="margin-top:8px;color:#067d3d;font-weight:600">✅ You confirmed receipt</div>' : ''}
          ${order.status === 'preparing' ? `<button class="js-cancel" data-id="${order.id}" style="margin-top:8px;padding:6px 12px;border:1px solid #b12704;color:#b12704;background:#fff;border-radius:8px;cursor:pointer">Cancel order</button>` : ''}
        </div>
      </div>

      <div class="order-details-grid">
        ${order.products.map((item) => orderProductHTML(order, item)).join('')}
      </div>
    </div>`;
}

function emptyOrdersHTML() {
  return `
    <div class="empty-orders-message">
      You have not placed any orders yet.
      <a class="button-primary view-products-link" href="amazon.html">View products</a>
    </div>`;
}

// ---------- Interactivity ----------
// "Buy it again" adds the product to the cart and briefly says "Added"
function handleBuyAgain(button) {
  addToCart(button.dataset.productId);
  renderHeaderCartQuantity();

  const message = button.querySelector('.buy-again-message');
  message.textContent = 'Added';
  setTimeout(() => {
    message.textContent = 'Buy it again';
  }, BUY_AGAIN_FEEDBACK_MS);
}

function setupBuyAgainButtons() {
  document.querySelectorAll('.js-buy-again').forEach((button) => {
    button.addEventListener('click', () => handleBuyAgain(button));
  });
}

// A way back to the shop
document.querySelector('.page-title').insertAdjacentHTML('beforebegin', '<a class="back-link" href="amazon.html">← Continue shopping</a>');

// ---------- Start ----------
let filter = 'all';
function renderOrders() {
  const grid = document.querySelector('.js-orders-grid');
  const list = orders.filter((o) => filter === 'all' || o.status === filter);
  const count = (f) => orders.filter((o) => f === 'all' || o.status === f).length;
  const tabs = ['all', ...Object.keys(STATUSES)].map((f) => `
    <button class="js-filter ofilter of-${f} ${filter === f ? 'on' : ''}" data-f="${f}">
      ${f === 'all' ? 'All' : STATUSES[f]} (${count(f)})</button>`).join('');
  grid.innerHTML = orders.length === 0
    ? emptyOrdersHTML()
    : `<div class="o-toolbar"><div class="o-toolbar-title">Show orders</div><div class="o-btns">${tabs}<button class="js-export ofilter of-all">⬇️ Download my orders</button></div></div>` + stageBanner(filter, list.length) + (list.length ? list.map(orderHTML).join('') : emptyStage(filter));
  setupBuyAgainButtons();
}
document.querySelector('.js-orders-grid').addEventListener('click', (e) => {
  const f = e.target.closest('.js-filter');
  const c = e.target.closest('.js-cancel');
  const r = e.target.closest('.js-received');
  if (e.target.closest('.js-export')) openExportDialog(orders, 'My orders');
  if (e.target.closest('.js-jump')) jumpToFirst('.order-container');
  if (f) { filter = f.dataset.f; renderOrders(); }
  if (r) {
    const id = r.dataset.id;
    confirmDialog({ title: 'Did you receive this order?', text: 'We will mark it as delivered and let the seller know.', ok: 'Yes, I received it' }).then((yes) => {
      if (!yes) return;
      confirmReceived(id); renderOrders(); toast('✅ Thank you! Your order is marked as delivered.');
      const o = orders.find((x) => x.id === id);
      confirmDialog({ title: 'Tell the seller on WhatsApp?', text: 'Send a quick message so they know it arrived.', ok: 'Open WhatsApp', cancel: 'No thanks' }).then((go) => {
        if (go) window.open('https://wa.me/233594251418?text=' + encodeURIComponent('Hello, I received my order ' + o.id.slice(0, 8) + '. Thank you!'), '_blank');
      });
    });
  }
  if (c) {
    confirmDialog({ title: 'Cancel this order?', text: 'The items go back in stock and the order will not be shipped.', ok: 'Yes, cancel it', cancel: 'Keep order', danger: true }).then((yes) => {
      if (yes) { setOrderStatus(c.dataset.id, 'cancelled'); renderOrders(); toast('Order cancelled'); }
    });
  }
});

initHeader();
renderOrders();
