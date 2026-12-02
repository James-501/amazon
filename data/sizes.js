// ---------- Size charts ----------
// Each product that needs a size has a chart: rows of { size, values: [chest, waist, hips] }.
// The admin can change a chart (or add one to a new product); it is saved in the browser.
import { loadFromStorage, saveToStorage } from '../scripts/utils/storage.js';

const KEY = 'sizeCharts';
export const SIZE_COLUMNS = ['Chest (cm)', 'Waist (cm)', 'Hips (cm)'];

// Used for the original clothing products until the admin edits them
export const DEFAULT_ROWS = [
  { size: 'S', values: ['86-91', '71-76', '89-94'] },
  { size: 'M', values: ['96-101', '81-86', '99-104'] },
  { size: 'L', values: ['106-111', '91-96', '109-114'] },
  { size: 'XL', values: ['116-121', '101-106', '119-124'] },
  { size: 'XXL', values: ['126-131', '111-116', '129-134'] }
];

// The chart for a product, or null when the product has no sizes
export function getSizeChart(product) {
  const saved = loadFromStorage(KEY, {});
  if (product.id in saved) return saved[product.id];
  return product.type === 'clothing' ? DEFAULT_ROWS : null;
}
export const needsSize = (product) => !!getSizeChart(product)?.length;

export function saveSizeChart(productId, rows) {
  const saved = loadFromStorage(KEY, {});
  saved[productId] = rows;
  saveToStorage(KEY, saved);
}
// Text the admin types  ->  rows.   "M, 96-101, 81-86, 99-104"  (one size per line)
export function parseSizeText(text) {
  return text.split('\n')
    .map((line) => line.split(',').map((part) => part.trim()))
    .filter((parts) => parts[0])
    .map((parts) => ({ size: parts[0], values: parts.slice(1, 4) }));
}
// Rows  ->  text for the editor
export const sizesToText = (rows) => (rows || []).map((r) => [r.size, ...r.values].join(', ')).join('\n');
