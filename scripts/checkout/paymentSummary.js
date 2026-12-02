import { cart, calculateCartQuantity } from '../../data/cart.js';
import { getProduct } from '../../data/products.js';
import { getDeliveryOption } from '../../data/deliveryOptions.js';
import { currentUser } from '../../data/auth.js';
import { formatPrice } from '../utils/money.js';
export const TAX_RATE = 0.1;
// Adds up the cart: items, shipping, tax and the final total (all in cents)
export function calculatePaymentTotals() {
  let productPriceCents = 0;
  let shippingPriceCents = 0;
  cart.forEach((cartItem) => {
    const product = getProduct(cartItem.productId);
    productPriceCents += product.priceCents * cartItem.quantity;
    shippingPriceCents += getDeliveryOption(cartItem.deliveryOptionId).priceCents;
  });
  const totalBeforeTaxCents = productPriceCents + shippingPriceCents;
  const taxCents = Math.round(totalBeforeTaxCents * TAX_RATE);
  return { productPriceCents, shippingPriceCents, totalBeforeTaxCents, taxCents, totalCents: totalBeforeTaxCents + taxCents };
}
function summaryRowHTML(label, text, extraClass = '') {
  return `<div class="payment-summary-row ${extraClass}"><div>${label}</div><div class="payment-summary-money">${text}</div></div>`;
}
export function renderPaymentSummary() {
  const totals = calculatePaymentTotals();
  const isCartEmpty = cart.length === 0;
  document.querySelector('.js-payment-summary').innerHTML = `
    <div class="payment-summary-title">Order Summary</div>
    ${summaryRowHTML(`Items (${calculateCartQuantity()}):`, formatPrice(totals.productPriceCents))}
    ${summaryRowHTML('Shipping &amp; handling:', formatPrice(totals.shippingPriceCents))}
    ${summaryRowHTML('Total before tax:', formatPrice(totals.totalBeforeTaxCents), 'subtotal-row')}
    ${summaryRowHTML(`Estimated tax (${TAX_RATE * 100}%):`, formatPrice(totals.taxCents))}
    ${summaryRowHTML('Order total:', formatPrice(totals.totalCents), 'total-row')}
    <button class="place-order-button button-primary js-place-order" ${isCartEmpty ? 'disabled' : ''}>Continue to payment</button>`;
  document.querySelector('.js-place-order').addEventListener('click', () => {
    window.location.href = currentUser() ? 'payment.html' : 'login.html?next=payment.html';
  });
}
