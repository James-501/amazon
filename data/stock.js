// ---------- Stock: how many of each product are available ----------
// The admin sets and updates these numbers; customers see them on the shop page.
import { loadFromStorage, saveToStorage } from '../scripts/utils/storage.js';
const KEY = 'stock';
export const DEFAULT_STOCK = 20;   // used until the admin sets a number
export function getStock(productId) {
  const saved = loadFromStorage(KEY, {});
  return productId in saved ? saved[productId] : DEFAULT_STOCK;
}
export function setStock(productId, amount) {
  const saved = loadFromStorage(KEY, {});
  saved[productId] = Math.max(0, Math.floor(Number(amount) || 0));
  saveToStorage(KEY, saved);
  return saved[productId];
}
export const changeStock = (productId, change) => setStock(productId, getStock(productId) + change);
