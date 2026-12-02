import { getOrder, getOrderProduct, STATUSES } from '../data/orders.js';
import { getProduct } from '../data/products.js';
import { dayjs, formatLongDate } from './utils/date.js';
import { initHeader } from './shared/header.js';

const STATUS_PREPARING = 'Preparing to ship';
const STATUS_SHIPPED = 'Shipping';
const STATUS_DELIVERED = 'Delivered';

// How far along the delivery is, from 0 to 100, based on the time that
// has passed between the order being placed and the estimated arrival.
function calculateProgressPercent(orderTime, deliveryTime) {
  const totalMs = dayjs(deliveryTime).diff(dayjs(orderTime));
  const passedMs = dayjs().diff(dayjs(orderTime));
  if (totalMs <= 0) return 100;

  const percent = (passedMs / totalMs) * 100;
  return Math.min(100, Math.max(0, percent));
}

function getStatus(progressPercent) {
  if (progressPercent < 50) return STATUS_PREPARING;
  if (progressPercent < 100) return STATUS_SHIPPED;
  return STATUS_DELIVERED;
}

// The 3 labels above the bar; the current one is highlighted
function progressLabelsHTML(currentStatus) {
  return [STATUS_PREPARING, STATUS_SHIPPED, STATUS_DELIVERED].map((status) => `
    <div class="progress-label ${status === currentStatus ? 'current-status' : ''}">
      ${status}
    </div>`).join('');
}

function trackingHTML(product, orderProduct, order) {
  // Status is set by the admin
  const progress = { preparing: 12, shipped: 55, delivered: 100 }[order.status] ?? 12;
  const status = { preparing: STATUS_PREPARING, shipped: STATUS_SHIPPED, delivered: STATUS_DELIVERED }[order.status] ?? STATUS_PREPARING;
  const dateString = formatLongDate(orderProduct.estimatedDeliveryTime);

  return `
    <a class="back-to-orders-link link-primary" href="orders.html">
      View all orders
    </a>

    <div class="delivery-date">
      ${status === STATUS_DELIVERED ? 'Delivered on' : 'Arriving on'} ${dateString}
    </div>

    <div class="product-info">${product.name}</div>
    <div class="product-info">Quantity: ${orderProduct.quantity}</div>

    <img class="product-image" src="${product.image}" alt="${product.name}">

    <div class="progress-labels-container">
      ${progressLabelsHTML(status)}
    </div>

    <div class="progress-bar-container">
      <div class="progress-bar" style="width: ${progress}%"></div>
    </div>
    ${order.status === 'cancelled' ? '<p style="color:#b12704;font-weight:500">This order was cancelled.</p>' : ''}
    <div style="margin-top:24px"><b>Order history</b>${(order.history || []).map((h) => `
      <div style="margin:6px 0">✓ ${STATUSES[h.status]}${h.note ? ' — ' + h.note : ''} <span style="color:#666">· ${new Date(h.time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span></div>`).join('')}</div>`;
}

function notFoundHTML() {
  return `
    <a class="back-to-orders-link link-primary" href="orders.html">
      View all orders
    </a>
    <div class="tracking-not-found">
      We could not find that package.
    </div>`;
}

// ---------- Start ----------
function renderTracking() {
  const params = new URLSearchParams(window.location.search);
  const order = getOrder(params.get('orderId'));
  const orderProduct = getOrderProduct(order, params.get('productId'));
  const product = getProduct(params.get('productId'));

  document.querySelector('.js-order-tracking').innerHTML =
    order && orderProduct && product
      ? trackingHTML(product, orderProduct, order)
      : notFoundHTML();
}

initHeader();
renderTracking();
