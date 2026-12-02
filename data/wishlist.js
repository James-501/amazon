// ---------- Wishlist (hearts on the shop page), saved in this browser ----------
import { loadFromStorage, saveToStorage } from '../scripts/utils/storage.js';
export const getWishlist = () => loadFromStorage('wishlist', []);
export const isWished = (productId) => getWishlist().includes(productId);
// Adds or removes a product; returns true when it is now on the wishlist
export function toggleWishlist(productId) {
  const list = getWishlist();
  const at = list.indexOf(productId);
  if (at > -1) list.splice(at, 1); else list.push(productId);
  saveToStorage('wishlist', list);
  return at === -1;
}
