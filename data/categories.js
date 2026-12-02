// ---------- Product categories (shop filters) ----------
// A product uses the category the admin picked. If none was picked, it is guessed from its name and keywords.
export const CATEGORIES = ['Fashion', 'Home & Kitchen', 'Appliances & Electronics', 'Sports & Outdoors', 'Beauty & Care', 'Groceries & Food', 'Other'];
// The first group that matches wins, so "running shoes" is Sports and not Fashion
const RULES = [
  ['Sports & Outdoors', ['sports', 'basketball', 'swimming', 'jogging', 'running', 'fitness', 'outdoor']],
  ['Appliances & Electronics', ['appliances', 'toaster', 'coffeemaker', 'blender', 'boiler', 'electronics', 'phone', 'charger', 'speaker', 'headphone', 'earbud']],
  ['Beauty & Care', ['beauty', 'soap', 'shea', 'cream', 'perfume', 'skincare', 'lotion']],
  ['Groceries & Food', ['groceries', 'honey', 'cocoa', 'chocolate', 'snacks', 'spice', 'peanuts']],
  ['Fashion', ['apparel', 'womens', 'mens', 'footwear', 'shoes', 'accessories', 'hoodie', 'sweater', 'tshirt', 'shirt', 'hat', 'pants', 'socks', 'sandals', 'shorts', 'swimsuit', 'jewelry', 'sunglasses', 'flats', 'beanie', 'robe', 'scarf', 'dress']],
  ['Home & Kitchen', ['kitchen', 'home', 'bathroom', 'bedroom', 'cookware', 'towel', 'curtain', 'dining', 'cleaning', 'bins', 'tissue', 'mirror', 'baking', 'container', 'bowl', 'sheets', 'bathmat', 'napkin']]
];
export function categoryOf(product) {
  if (product.category) return product.category;
  const text = [product.name, ...(product.keywords || [])].join(' ').toLowerCase();
  const hit = RULES.find(([, words]) => words.some((w) => text.includes(w)));
  return hit ? hit[0] : 'Other';
}
