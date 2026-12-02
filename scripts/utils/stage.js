// ---------- Banner shown above a list of orders for each stage ----------
const TEXT = {
  all: ['🧾', 'All orders', 'Everything in one place, newest first.'],
  preparing: ['📦', 'Preparing to ship', 'These items are being packed. They move to Shipping once they leave the store.'],
  shipped: ['🚚', 'Shipping', 'These orders are on their way. Track each package for the latest update.'],
  delivered: ['✅', 'Delivered', 'These orders have arrived safely. Thank you for shopping with us!'],
  cancelled: ['🚫', 'Cancelled', 'These orders were cancelled and will not be shipped.']
};
export function stageBanner(filter, count) {
  const [ic, title, text] = TEXT[filter] || TEXT.all;
  return `<div class="stage stg-${filter}"><span class="stage-ic">${ic}</span><div><b>${title}</b><p>${text}</p></div><button type="button" class="stage-count js-jump" title="Jump to the list">${count} order${count === 1 ? '' : 's'} ↓</button></div>`;
}
export function emptyStage(filter) {
  const [ic, title] = TEXT[filter] || TEXT.all;
  return `<div class="stage-empty"><div class="stage-empty-ic">${ic}</div><b>Nothing in “${title}” yet</b><p>Orders will show up here as soon as they reach this stage.</p></div>`;
}
// Scrolls to the first item of a list and outlines it for a moment (no flashing)
export function jumpToFirst(selector) {
  const first = document.querySelector(selector);
  if (!first) return;
  first.scrollIntoView({ behavior: 'smooth', block: 'center' });
  first.classList.add('spot');
  setTimeout(() => first.classList.remove('spot'), 2200);
}
