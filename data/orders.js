import { loadFromStorage, saveToStorage } from '../scripts/utils/storage.js';
import { cart, clearCart } from './cart.js';
import { currentUser } from './auth.js';
import { changeStock } from './stock.js';
import { getDeliveryOption, calculateDeliveryDate } from './deliveryOptions.js';

const ORDERS_KEY = 'orders';

export const orders = loadFromStorage(ORDERS_KEY, []);

export const STATUSES = { preparing: 'Preparing to ship', shipped: 'Shipping', delivered: 'Delivered', cancelled: 'Cancelled' };
// ---------- Stock rules ----------
// Stock goes down when the order is placed. It is never counted twice, so:
//  - an order that was not counted yet (stockTaken === false) is counted when its delivery is verified
//  - a cancelled order gives its quantities back
function takeStock(order) {
  if (order.stockTaken !== false) return;
  order.products.forEach((i) => changeStock(i.productId, -i.quantity));
  order.stockTaken = true;
}
function returnStock(order) {
  if (order.stockTaken === false) return;
  order.products.forEach((i) => changeStock(i.productId, i.quantity));
  order.stockTaken = false;
}
export function setOrderStatus(orderId, status) {
  const order = orders.find((o) => o.id === orderId);
  if (!order) return;
  if (status === 'cancelled' && order.status !== 'cancelled') returnStock(order);
  if (status === 'delivered') takeStock(order);
  order.status = status;
  order.history = [...(order.history || []), { status, time: new Date().toISOString() }];
  saveOrders();
}
// The customer tells the seller the order arrived
export function confirmReceived(orderId) {
  const order = orders.find((o) => o.id === orderId);
  if (!order) return;
  takeStock(order);
  order.status = 'delivered';
  order.confirmedByCustomer = true;
  order.history = [...(order.history || []), { status: 'delivered', time: new Date().toISOString(), note: 'Customer confirmed receipt' }];
  saveOrders();
}
export function setPaymentStatus(orderId, status) {
  const order = orders.find((o) => o.id === orderId);
  if (order?.payment) { order.payment.status = status; saveOrders(); }
}
// Only the signed-in customer's own orders
export function getMyOrders() {
  const user = currentUser();
  return user ? orders.filter((o) => o.email === user.email) : [];
}
export function saveOrders() {
  saveToStorage(ORDERS_KEY, orders);
}

// crypto.randomUUID only exists in secure contexts (https / localhost),
// so fall back to a simple random id otherwise.
function generateId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function getOrder(orderId) {
  const order = orders.find((o) => o.id === orderId);
  const user = currentUser();
  return order && user && (user.isAdmin || order.email === user.email) ? order : undefined;
}

// Find one product line inside an order
export function getOrderProduct(order, productId) {
  return order?.products.find((item) => item.productId === productId);
}

// Turns the current cart into an order, saves it and empties the cart.
// Dates are stored as ISO strings because localStorage only stores text.
export function placeOrder(totalCents, details = {}) {
  const user = currentUser();
  const order = {
    id: generateId(),
    email: user.email,
    customerName: details.name || user.name,
    phone: details.phone,
    address: details.address,
    payment: details.payment || null,
    status: 'preparing',
    history: [{ status: 'preparing', time: new Date().toISOString() }],
    orderTime: new Date().toISOString(),
    totalCents,
    stockTaken: false,
    products: cart.map((cartItem) => ({
      productId: cartItem.productId,
      quantity: cartItem.quantity,
      size: cartItem.size || null,
      estimatedDeliveryTime: calculateDeliveryDate(
        getDeliveryOption(cartItem.deliveryOptionId)
      ).toISOString()
    }))
  };

  // Newest orders go first
  // Take the bought quantities out of stock
  orders.unshift(order);
  takeStock(order);
  saveOrders();
  clearCart();

  return order;
}
