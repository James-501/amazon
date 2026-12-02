import { loadFromStorage, saveToStorage } from '../scripts/utils/storage.js';
import { getProduct } from './products.js';

const CART_KEY = 'cart';
const DEFAULT_DELIVERY_OPTION_ID = '1';
export const MAX_ITEM_QUANTITY = 999;

// ---------- Loading ----------
// Load the saved cart and throw away anything that is invalid
// (e.g. a product that no longer exists), so the rest of the
// app can trust the data.
function loadCart() {
  const savedCart = loadFromStorage(CART_KEY, []);
  if (!Array.isArray(savedCart)) return [];
  return savedCart.filter((item) => getProduct(item.productId));
}

export let cart = loadCart();

function saveCart() {
  saveToStorage(CART_KEY, cart);
}

// ---------- Helpers ----------
export function findCartItem(productId) {
  return cart.find((cartItem) => cartItem.productId === productId);
}

// Total number of items (adds up the quantity of every cart item)
export function calculateCartQuantity() {
  return cart.reduce((total, cartItem) => total + cartItem.quantity, 0);
}

// A valid quantity is a whole number from 1 to MAX_ITEM_QUANTITY
export function isValidQuantity(quantity) {
  return Number.isInteger(quantity)
    && quantity >= 1
    && quantity <= MAX_ITEM_QUANTITY;
}

// ---------- Changing the cart ----------
import { getStock } from './stock.js';

export function addToCart(productId, quantity = 1, size = null) {
  const matchingItem = findCartItem(productId);

  if (matchingItem) {
    // Already in the cart: just increase the quantity (up to the max)
    matchingItem.quantity = Math.min(
      matchingItem.quantity + quantity,
      MAX_ITEM_QUANTITY,
      getStock(productId)   // never more than the admin says is available
    );
    if (size) matchingItem.size = size;
  } else {
    cart.push({
      productId,
      quantity,
      size,
      deliveryOptionId: DEFAULT_DELIVERY_OPTION_ID
    });
  }

  saveCart();
}

export function removeFromCart(productId) {
  cart = cart.filter((cartItem) => cartItem.productId !== productId);
  saveCart();
}

// Returns true if the quantity was updated, false if it was invalid
export function updateQuantity(productId, newQuantity) {
  const matchingItem = findCartItem(productId);

  if (!matchingItem || !isValidQuantity(newQuantity) || newQuantity > getStock(productId)) {
    return false;
  }

  matchingItem.quantity = newQuantity;
  saveCart();
  return true;
}

export function updateDeliveryOption(productId, deliveryOptionId) {
  const matchingItem = findCartItem(productId);

  // Without this check the app would crash on an unknown product
  if (!matchingItem) return;

  matchingItem.deliveryOptionId = deliveryOptionId;
  saveCart();
}

export function clearCart() {
  cart = [];
  saveCart();
}
