import { calculateCartQuantity } from '../../data/cart.js';

// "Checkout (3 items)" at the top of the checkout page
export function renderCheckoutHeader() {
  const quantity = calculateCartQuantity();
  const link = document.querySelector('.js-return-to-home-link');
  if (!link) return;
  // "Checkout" leads to the payment page when the cart has items, or back to the products when it is empty
  const checkout = document.querySelector('.js-checkout-link');
  if (checkout) { checkout.href = quantity > 0 ? 'payment.html' : 'amazon.html'; checkout.title = quantity > 0 ? 'Go to payment' : 'Your cart is empty. Back to the shop'; }

  link.textContent = `${quantity} ${quantity === 1 ? 'item' : 'items'}`;
}
