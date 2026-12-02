import { addToCart, findCartItem } from '../data/cart.js';
import { getStock } from '../data/stock.js';
import { getWishlist, isWished, toggleWishlist } from '../data/wishlist.js';
import { initSlider } from './utils/slider.js';
import { toast } from './utils/dialog.js';
import { CATEGORIES, categoryOf } from '../data/categories.js';
import { icon } from './utils/icons.js';
import { needsSize, getSizeChart, SIZE_COLUMNS } from '../data/sizes.js';
import { products } from '../data/products.js';
import { formatPrice } from './utils/money.js';
import { initHeader, renderHeaderCartQuantity } from './shared/header.js';

const ADDED_MESSAGE_DURATION_MS = 2000;
const MAX_QUANTITY_OPTIONS = 10;

// Remembers the "Added" message timers so that clicking quickly
// on the same product restarts the timer instead of stacking them.
const addedMessageTimeouts = {};

// ---------- HTML builders ----------
// <option> tags for the quantity dropdown (1 to 10)
function quantityOptionsHTML(available = MAX_QUANTITY_OPTIONS) {
  let html = '';
  for (let quantity = 1; quantity <= Math.min(MAX_QUANTITY_OPTIONS, Math.max(available, 1)); quantity++) {
    html += `<option value="${quantity}" ${quantity === 1 ? 'selected' : ''}>${quantity}</option>`;
  }
  return html;
}

// Clothing items get a link to the size chart
function sizeChartHTML(product) {
  if (!needsSize(product)) return '';
  return `<button class="size-btn js-size" data-product-id="${product.id}">${icon('ruler')} Size chart<b class="js-size-label-${product.id}"></b></button>`;
}

// Shows how many are left (set by the admin)
function stockHTML(product) {
  const left = getStock(product.id);
  if (left <= 0) return '<div class="stock out">❌ Out of stock</div>';
  if (left <= 5) return `<div class="stock low">⚠️ Only ${left} left</div>`;
  return `<div class="stock ok">✅ In stock (${left})</div>`;
}

function productHTML(product) {
  return `
    <div class="product-container" data-id="${product.id}">
      <button type="button" class="wish js-wish ${isWished(product.id) ? 'on' : ''}" data-id="${product.id}" aria-label="Save to wishlist" title="Save to wishlist">♥</button>
      <div class="product-image-container">
        <img class="product-image" src="${product.image}" alt="${product.name}">
      </div>

      <div class="product-name limit-text-to-2-lines">
        ${product.name}
      </div>

      <div class="product-rating-container">
        <img class="product-rating-stars"
          src="images/ratings/rating-${product.rating.stars * 10}.png">
        <div class="product-rating-count link-primary">
          ${product.rating.count}
        </div>
      </div>

      <div class="product-price">
        ${formatPrice(product.priceCents)}
      </div>

      ${stockHTML(product)}
      <div class="p-deliv">🚚 Tracked delivery</div>

      <div class="product-quantity-container">
        <select class="js-quantity-selector-${product.id}">
          ${quantityOptionsHTML(getStock(product.id))}
        </select>
      </div>

      ${sizeChartHTML(product)}

      <div class="product-spacer"></div>

      <div class="added-to-cart js-added-to-cart-${product.id}">
        <img src="images/icons/checkmark.png">
        Added
      </div>

      <button class="add-to-cart-button button-primary js-add-to-cart"
        data-product-id="${product.id}" ${getStock(product.id) <= 0 ? 'disabled' : ''}>
        ${getStock(product.id) <= 0 ? 'Out of stock' : 'Add to Cart'}
      </button>
    </div>`;
}

// ---------- Searching ----------
// A product matches if the search term is in its name or one of its keywords
function filterProducts(searchTerm) {
  if (!searchTerm) return products;

  const term = searchTerm.toLowerCase();
  return products.filter((product) =>
    product.name.toLowerCase().includes(term)
    || product.keywords.some((keyword) => keyword.toLowerCase().includes(term))
  );
}

// ---------- Rendering ----------
// ---------- The product list: category, stock filter and sorting ----------
const params = new URLSearchParams(window.location.search);
const view = { cat: params.get('cat') || 'All', sort: 'featured', inStock: false };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SORTERS = {
  'price-asc': (a, b) => a.priceCents - b.priceCents,
  'price-desc': (a, b) => b.priceCents - a.priceCents,
  rating: (a, b) => b.rating.stars - a.rating.stars || b.rating.count - a.rating.count
};
function renderProductsGrid() {
  const searchTerm = params.get('search');
  const grid = document.querySelector('.js-products-grid');
  let list = filterProducts(searchTerm).filter((p) => view.cat === 'All' || (view.cat === 'Wishlist' ? isWished(p.id) : categoryOf(p) === view.cat));
  if (view.inStock) list = list.filter((p) => getStock(p.id) > 0);
  if (SORTERS[view.sort]) list = [...list].sort(SORTERS[view.sort]);
  document.querySelector('.js-count').textContent = `${list.length} product${list.length === 1 ? '' : 's'}${searchTerm ? ` for “${searchTerm}”` : ''}${view.cat !== 'All' ? ` in ${view.cat}` : ''}`;
  grid.innerHTML = list.length ? list.map(productHTML).join('') : `
    <div class="no-results-message">
      <div class="nr-ic">🔍</div><b>No products found</b>
      <p>${view.cat === 'Wishlist' ? 'Your wishlist is empty. Tap ♥ on any product to save it here.' : 'Try a different search, category or sort order.'}</p>
      <a class="link-primary" href="amazon.html">View all products</a>
    </div>`;
}
// Trust strip, category buttons and the sort / stock tools (built once, above the product grid)
function buildShopTools() {
  const counts = {};
  products.forEach((p) => { const c = categoryOf(p); counts[c] = (counts[c] || 0) + 1; });
  const cats = ['All', ...CATEGORIES.filter((c) => counts[c])];
  if (view.cat !== 'Wishlist' && !cats.includes(view.cat)) view.cat = 'All';
  document.querySelector('.js-products-grid').insertAdjacentHTML('beforebegin', `<div class="shop-tools">
    <div class="trust">
      <a href="help.html#tracking"><b>🚚 Tracked delivery</b><span>Follow every order</span></a><a href="help.html#payment"><b>🔒 Secure payment</b><span>Mobile Money, card or cash</span></a>
      <a href="help.html#cancel"><b>↩️ Easy cancellation</b><span>Before it ships</span></a><a href="https://wa.me/233594251418?text=Hello%2C%20I%20need%20help." target="_blank" rel="noopener"><b>🛟 Support</b><span>Chat on WhatsApp</span></a></div>
    <div class="cat-bar">${cats.map((c) => `<button type="button" class="cat ${c === view.cat ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}<em>${c === 'All' ? products.length : counts[c]}</em></button>`).join('')}<button type="button" class="cat ${view.cat === 'Wishlist' ? 'on' : ''}" data-cat="Wishlist">♥ Wishlist<em class="js-wcount">${getWishlist().length}</em></button></div>
    <div class="toolbar"><span class="js-count"></span><div class="tb-right"><label class="tb-check"><input type="checkbox" class="js-instock"> In stock only</label>
      <label>Sort by <select class="js-sort"><option value="featured">Featured</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="rating">Top rated</option></select></label></div></div></div>`);
  const tools = document.querySelector('.shop-tools');
  tools.addEventListener('click', (e) => {
    const b = e.target.closest('.cat'); if (!b) return;
    view.cat = b.dataset.cat;
    tools.querySelectorAll('.cat').forEach((x) => x.classList.toggle('on', x === b));
    // Keep the address in step so the page can be shared, then show the products
    const url = new URL(location.href);
    if (view.cat === 'All') url.searchParams.delete('cat'); else url.searchParams.set('cat', view.cat);
    history.replaceState(null, '', url);
    renderProductsGrid();
    tools.querySelector('.toolbar').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  tools.addEventListener('change', (e) => {
    if (e.target.matches('.js-sort')) view.sort = e.target.value;
    if (e.target.matches('.js-instock')) view.inStock = e.target.checked;
    renderProductsGrid();
  });
}
// A quick look at one product without leaving the page
function openQuickView(productId) {
  const p = products.find((x) => x.id === productId);
  const left = getStock(productId);
  const ov = document.createElement('div');
  ov.className = 'sz-ov';
  ov.innerHTML = `<div class="sz-box qv"><button type="button" class="qv-x" aria-label="Close">✕</button>
    <div class="qv-img"><img src="${p.image}" alt=""></div>
    <div class="qv-info"><h3>${esc(p.name)}</h3>
      <div class="qv-rate"><img src="images/ratings/rating-${p.rating.stars * 10}.png" height="18" alt=""> <span>${p.rating.count} ratings</span></div>
      <div class="qv-price">${formatPrice(p.priceCents)}</div>${stockHTML(p)}
      <ul class="qv-list"><li>🚚 Tracked delivery from preparing to delivered</li><li>🔒 Pay with Mobile Money, card or cash on delivery</li><li>↩️ Cancel any time before it ships</li></ul>
      ${needsSize(p) ? `<button type="button" class="size-btn js-qv-size">${icon('ruler')} Size chart</button>` : ''}
      <div class="qv-buy"><button type="button" class="btn qv-wish js-qv-wish ${isWished(p.id) ? 'on' : ''}" title="Save to wishlist">♥</button><select class="js-qv-qty" ${left <= 0 ? 'disabled' : ''}>${quantityOptionsHTML(left)}</select>
        <button type="button" class="button-primary js-qv-add" ${left <= 0 ? 'disabled' : ''}>${left <= 0 ? 'Out of stock' : 'Add to Cart'}</button></div></div></div>`;
  document.body.append(ov);
  const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  ov.addEventListener('click', (e) => {
    if (e.target === ov || e.target.closest('.qv-x')) close();
    else if (e.target.closest('.js-qv-size')) openSizeModal(productId);
    else if (e.target.closest('.js-qv-wish')) { const card = document.querySelector(`.js-wish[data-id="${productId}"]`); if (card) handleWish(card); e.target.closest('.js-qv-wish').classList.toggle('on', isWished(productId)); }
    else if (e.target.closest('.js-qv-add')) {
      const selector = document.querySelector(`.js-quantity-selector-${productId}`);
      if (selector) selector.value = ov.querySelector('.js-qv-qty').value;
      close(); handleAddToCart(productId);
    }
  });
}

// ---------- Interactivity ----------
// Briefly shows the green "Added" message under a product
function showAddedMessage(productId) {
  const message = document.querySelector(`.js-added-to-cart-${productId}`);
  message.classList.add('added-to-cart-visible');

  clearTimeout(addedMessageTimeouts[productId]);
  addedMessageTimeouts[productId] = setTimeout(() => {
    message.classList.remove('added-to-cart-visible');
  }, ADDED_MESSAGE_DURATION_MS);
}

const chosenSize = {}; // productId -> the size the customer picked

// Pop-up size chart (from the admin's table): tap a row to choose that size
function openSizeModal(productId, thenAdd = false) {
  const product = products.find((p) => p.id === productId);
  const rows = getSizeChart(product);
  const ov = document.createElement('div');
  ov.className = 'sz-ov';
  ov.innerHTML = `<div class="sz-box"><h3 style="margin-top:0">${icon('ruler', 22)} Size chart</h3>
    <p style="color:#555;margin:0">${product.name} · tap a row to choose your size</p>
    <div style="overflow-x:auto"><table class="sz-table"><tr><th>Size</th>${SIZE_COLUMNS.map((c) => `<th>${c}</th>`).join('')}</tr>
    ${rows.map((r) => `<tr class="sz-row ${chosenSize[productId] === r.size ? 'on' : ''}" data-s="${r.size}"><td><b>${r.size}</b></td>${SIZE_COLUMNS.map((_, i) => `<td>${r.values[i] || '-'}</td>`).join('')}</tr>`).join('')}</table></div>
    <p class="js-sz-msg" style="min-height:20px;margin:0 0 10px;color:#067d3d;font-weight:600">${chosenSize[productId] ? 'Selected size: ' + chosenSize[productId] : ''}</p>
    <button class="button-primary js-sz-done" style="width:100%;height:42px;border-radius:8px;cursor:pointer">${thenAdd ? 'Add to cart' : 'Done'}</button></div>`;
  document.body.append(ov);
  ov.addEventListener('click', (e) => {
    if (e.target === ov) ov.remove();
    const row = e.target.closest('.sz-row');
    if (row) {
      chosenSize[productId] = row.dataset.s;
      ov.querySelectorAll('.sz-row').forEach((r) => r.classList.toggle('on', r === row));
      ov.querySelector('.js-sz-msg').textContent = 'Selected size: ' + row.dataset.s;
      ov.querySelector('.js-sz-msg').style.color = '#067d3d';
      document.querySelector(`.js-size-label-${productId}`).textContent = ' · ' + row.dataset.s;
      document.querySelector(`.js-size[data-product-id="${productId}"]`).classList.add('picked');
    }
    if (e.target.closest('.js-sz-done')) {
      if (!chosenSize[productId]) { const m = ov.querySelector('.js-sz-msg'); m.textContent = 'Please tap a row to pick a size.'; m.style.color = '#b12704'; return; }
      ov.remove();
      if (thenAdd) handleAddToCart(productId);
    }
  });
}

function handleAddToCart(productId) {
  const product = products.find((p) => p.id === productId);
  if (needsSize(product) && !chosenSize[productId]) { openSizeModal(productId, true); return; }
  // Add the quantity chosen in this product's dropdown
  const selector = document.querySelector(`.js-quantity-selector-${productId}`);
  // Do not let the customer take more than the admin has in stock
  const left = getStock(productId) - (findCartItem(productId)?.quantity || 0);
  if (left < Number(selector.value)) { toast(left <= 0 ? 'No more of this product is in stock.' : `Only ${left} more available.`); return; }
  addToCart(productId, Number(selector.value), chosenSize[productId] || null);

  renderHeaderCartQuantity();
  showAddedMessage(productId);
}


// Heart button: save or remove a product from the wishlist
function handleWish(button) {
  const now = toggleWishlist(button.dataset.id);
  button.classList.toggle('on', now);
  const count = document.querySelector('.js-wcount');
  if (count) count.textContent = getWishlist().length;
  toast(now ? '♥ Saved to your wishlist' : 'Removed from your wishlist');
  if (view.cat === 'Wishlist' && !now) renderProductsGrid();
}
// One click listener on the grid keeps working after the grid is redrawn (filters, sorting)
function setupGridClicks() {
  document.querySelector('.js-products-grid').addEventListener('click', (e) => {
    const add = e.target.closest('.js-add-to-cart');
    if (add) return handleAddToCart(add.dataset.productId);
    const size = e.target.closest('.js-size');
    if (size) return openSizeModal(size.dataset.productId);
    const wish = e.target.closest('.js-wish');
    if (wish) return handleWish(wish);
    const quick = e.target.closest('.product-image-container, .product-name');
    if (quick) openQuickView(quick.closest('.product-container').dataset.id);
  });
}

// ---------- Start ----------
initHeader();
buildShopTools();
renderProductsGrid();
if (!params.get('search')) initSlider(document.querySelector('.shop-tools'));
setupGridClicks();
// A link such as amazon.html?product=ID (from My orders) opens that product
if (params.get('product') && products.some((p) => p.id === params.get('product'))) openQuickView(params.get('product'));
