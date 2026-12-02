import {
  cart,
  removeFromCart,
  updateQuantity,
  updateDeliveryOption,
  isValidQuantity,
  MAX_ITEM_QUANTITY
} from '../../data/cart.js';
import { getProduct } from '../../data/products.js';
import {
  deliveryOptions,
  getDeliveryOption,
  calculateDeliveryDate
} from '../../data/deliveryOptions.js';
import { formatCurrency, formatPrice } from '../utils/money.js';
import { formatLongDate } from '../utils/date.js';
import { renderCheckoutHeader } from './checkoutHeader.js';
import { renderPaymentSummary } from './paymentSummary.js';
import { renderHeaderCartQuantity } from '../shared/header.js';

// ---------- HTML builders ----------
// One radio button row for each delivery option of one cart item
function deliveryOptionsHTML(productId, cartItem) {
  return deliveryOptions.map((deliveryOption) => {
    const dateString = formatLongDate(calculateDeliveryDate(deliveryOption));
    const priceString = deliveryOption.priceCents === 0
      ? 'FREE'
      : `${formatPrice(deliveryOption.priceCents)} -`;
    const isChecked = deliveryOption.id === cartItem.deliveryOptionId;

    return `
      <div class="delivery-option js-delivery-option"
        data-product-id="${productId}"
        data-delivery-option-id="${deliveryOption.id}">
        <input type="radio" class="delivery-option-input"
          name="delivery-option-${productId}"
          ${isChecked ? 'checked' : ''}>
        <div>
          <div class="delivery-option-date">${dateString}</div>
          <div class="delivery-option-price">${priceString} Shipping</div>
        </div>
      </div>`;
  }).join('');
}

function cartItemHTML(cartItem) {
  const product = getProduct(cartItem.productId);
  const deliveryOption = getDeliveryOption(cartItem.deliveryOptionId);
  const dateString = formatLongDate(calculateDeliveryDate(deliveryOption));

  return `
    <div class="cart-item-container js-cart-item-container-${product.id}">
      <div class="delivery-date">
        Delivery date: ${dateString}
      </div>

      <div class="cart-item-details-grid">
        <img class="product-image" src="${product.image}" alt="${product.name}">

        <div class="cart-item-details">
          <div class="product-name">${product.name}</div>
          ${cartItem.size ? `<div>Size: <b>${cartItem.size}</b></div>` : ''}
          <div class="product-price">${formatPrice(product.priceCents)}</div>
          <div class="product-quantity">
            <span>
              Quantity: <span class="quantity-label js-quantity-label-${product.id}">${cartItem.quantity}</span>
            </span>
            <span class="update-quantity-link link-primary js-update-link"
              data-product-id="${product.id}">Update</span>
            <input class="quantity-input js-quantity-input-${product.id}"
              type="number" min="1" max="${MAX_ITEM_QUANTITY}"
              value="${cartItem.quantity}">
            <span class="save-quantity-link link-primary js-save-link"
              data-product-id="${product.id}">Save</span>
            <span class="delete-quantity-link link-primary js-delete-link"
              data-product-id="${product.id}">Delete</span>
          </div>
        </div>

        <div class="delivery-options">
          <div class="delivery-options-title">Choose a delivery option:</div>
          ${deliveryOptionsHTML(product.id, cartItem)}
        </div>
      </div>
    </div>`;
}

function emptyCartHTML() {
  return `
    <div class="empty-cart-message">
      Your cart is empty.
      <a class="button-primary view-products-link" href="amazon.html">View products</a>
    </div>`;
}

// ---------- Refreshing ----------
// Whenever the cart changes, everything that shows cart data must be redrawn
function refreshCheckout() {
  renderCheckoutHeader();
  renderHeaderCartQuantity();
  renderOrderSummary();
  renderPaymentSummary();
}

// ---------- Event handlers ----------
// Switches a cart item between "showing quantity" and "editing quantity"
function setEditingQuantity(productId, isEditing) {
  const container = document.querySelector(`.js-cart-item-container-${productId}`);
  container.classList.toggle('is-editing-quantity', isEditing);

  if (isEditing) {
    document.querySelector(`.js-quantity-input-${productId}`).focus();
  }
}

function saveQuantity(productId) {
  const input = document.querySelector(`.js-quantity-input-${productId}`);
  const newQuantity = Number(input.value);

  if (!isValidQuantity(newQuantity)) {
    alert(`Quantity must be a whole number from 1 to ${MAX_ITEM_QUANTITY}.`);
    input.focus();
    return;
  }

  updateQuantity(productId, newQuantity);
  refreshCheckout();
}

function setupDeleteLinks() {
  document.querySelectorAll('.js-delete-link').forEach((link) => {
    link.addEventListener('click', () => {
      removeFromCart(link.dataset.productId);
      refreshCheckout();
    });
  });
}

function setupQuantityEditing() {
  document.querySelectorAll('.js-update-link').forEach((link) => {
    link.addEventListener('click', () => {
      setEditingQuantity(link.dataset.productId, true);
    });
  });

  document.querySelectorAll('.js-save-link').forEach((link) => {
    link.addEventListener('click', () => saveQuantity(link.dataset.productId));
  });

  // Pressing Enter inside the box saves, Escape cancels
  cart.forEach((cartItem) => {
    const input = document.querySelector(`.js-quantity-input-${cartItem.productId}`);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') saveQuantity(cartItem.productId);
      if (event.key === 'Escape') refreshCheckout();
    });
  });
}

function setupDeliveryOptions() {
  document.querySelectorAll('.js-delivery-option').forEach((element) => {
    element.addEventListener('click', () => {
      const { productId, deliveryOptionId } = element.dataset;
      updateDeliveryOption(productId, deliveryOptionId);
      refreshCheckout();
    });
  });
}

// ---------- Main ----------
export function renderOrderSummary() {
  const orderSummary = document.querySelector('.js-order-summary');

  if (cart.length === 0) {
    orderSummary.innerHTML = emptyCartHTML();
    return;
  }

  orderSummary.innerHTML = cart.map(cartItemHTML).join('');

  setupDeleteLinks();
  setupQuantityEditing();
  setupDeliveryOptions();
}
