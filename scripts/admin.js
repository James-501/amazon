import { isAdmin, currentUser, getUsers, getVisitors, blockUser, unblockUser, deleteUserByAdmin, setUserRole, resetEverything, ADMIN_EMAIL, ADMIN_WHATSAPP } from '../data/auth.js';
import { confirmDialog } from './utils/dialog.js';
import { api } from './utils/api.js';
import { orders, setOrderStatus, setPaymentStatus, STATUSES } from '../data/orders.js';
import { products, getProduct } from '../data/products.js';
import { formatCurrency } from './utils/money.js';
import { loadFromStorage, saveToStorage } from './utils/storage.js';
import { openExportDialog } from './utils/export.js';
import { CATEGORIES, categoryOf } from '../data/categories.js';
import { getStock, setStock, changeStock, DEFAULT_STOCK } from '../data/stock.js';
import { getSizeChart, saveSizeChart, parseSizeText, sizesToText, DEFAULT_ROWS } from '../data/sizes.js';
import { stageBanner, emptyStage, jumpToFirst } from './utils/stage.js';
import { contactCards } from './utils/contact.js';
import { initHeader } from './shared/header.js';
if (!isAdmin()) location.href = 'login.html?next=admin.html';
initHeader();
const root = document.querySelector('.js-admin');
// S = what the dashboard is showing right now
const S = { tab: 'overview', filter: 'all', editSizes: null, editProduct: null };
function toast(message) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.append(t); }
  t.textContent = message; t.classList.add('show');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2400);
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (c) => 'GH₵' + formatCurrency(c);
const when = (t) => new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
const COLORS = { preparing: '#f59e0b', shipped: '#2563eb', delivered: '#16a34a', cancelled: '#dc2626' };
const NAV = [['overview', '📊', 'Overview', 'Your business at a glance'], ['orders', '📦', 'Orders', 'Prepare, ship and deliver orders'], ['customers', '🛡️', 'Users & access', 'Every account: block, unblock, delete or make admin'],
  ['visitors', '👀', 'Visitors', 'Everyone who visited the site'], ['products', '🛍️', 'Products', 'Add and manage what you sell'], ['account', '⚙️', 'Settings', 'Contact details and payments']];
const itemsHTML = (o) => o.products.map((i) => { const p = getProduct(i.productId); return p ? `<span title="${esc(p.name)}"><img src="${esc(p.image)}" alt=""></span>` : ''; }).join('');
const itemNames = (o) => o.products.map((i) => esc(getProduct(i.productId)?.name || 'Removed product') + ' ×' + i.quantity + (i.size ? ' · Size ' + esc(i.size) : '')).join('<br>');
function stageProducts(list) {
  const m = {};
  list.forEach((o) => o.products.forEach((i) => { const p = getProduct(i.productId); if (!p) return; const k = i.productId + (i.size || ''); m[k] = m[k] || { p, size: i.size, q: 0 }; m[k].q += i.quantity; }));
  return Object.values(m);
}
const payState = (o) => (o.payment?.status === 'paid' ? (o.payment.browserPaid ? '<span class="badge shipped" title="Paid in the Paystack window. Confirm it in your Paystack dashboard.">Paid · confirm in Paystack</span>' : '<span class="badge delivered">Paid</span>') : '<span class="badge">Awaiting payment</span>');
// Products that are running out, so the admin can top up the stock
function lowStockPanel() {
  const low = products.filter((p) => getStock(p.id) <= 5);
  if (!low.length) return '';
  return `<div class="panel"><h3>📉 Low stock</h3><div class="pgrid">${low.map((p) => `<div class="pitem"><img src="${esc(p.image)}" alt=""><div><b>${esc(p.name)}</b><span class="mut">${getStock(p.id) === 0 ? '❌ Out of stock' : '⚠️ ' + getStock(p.id) + ' left'}</span></div></div>`).join('')}</div><p><button class="btn btn-p" data-tab="products">📦 Update stock</button></p></div>`;
}
function overview() {
  const n = (s) => orders.filter((o) => o.status === s).length, max = Math.max(1, ...Object.keys(STATUSES).map(n));
  const unpaid = orders.filter((o) => o.payment && o.payment.status !== 'paid' && o.status !== 'cancelled').length;
  const recent = orders.slice(0, 5).map((o) => `<tr><td><b>#${esc(o.id.slice(0, 8))}</b></td><td>${when(o.orderTime)}</td><td>${esc(o.customerName)}</td><td>${o.products.reduce((a, i) => a + i.quantity, 0)}</td><td>${o.payment ? payState(o) : '—'}</td><td><b>${money(o.totalCents)}</b></td><td><span class="badge ${o.status}">${STATUSES[o.status]}</span></td></tr>`).join('');
  return `<div class="stats">${[['c1', '📦', 'Orders', orders.length], ['c2', '💰', 'Revenue', money(orders.reduce((a, o) => a + o.totalCents, 0))], ['c3', '👥', 'Customers', getUsers().filter((u) => !u.isAdmin).length], ['c4', '👀', 'Visitors', getVisitors().length]].map(([c, i, l, v]) => `<div class="stat ${c}"><span>${i} ${l}</span><b>${v}</b></div>`).join('')}</div>
  <div class="panel"><h3>🚚 Order pipeline</h3>${Object.keys(STATUSES).map((s) => `<div class="bar-row click" data-gostatus="${s}" title="Show these orders and products"><span>${STATUSES[s]}</span><div class="bar-t"><i style="width:${n(s) / max * 100}%;background:${COLORS[s]}"></i></div><b>${n(s)}</b></div>`).join('')}
    <p class="mut">👆 Click a stage to see its orders and products. 💳 ${unpaid} order(s) waiting for payment confirmation.</p></div>
  ${lowStockPanel()}
  ${orders.some((o) => o.confirmedByCustomer) ? `<div class="panel"><h3>🙋 Customers who confirmed receiving</h3>${orders.filter((o) => o.confirmedByCustomer).slice(0, 5).map((o) => `<div class="row"><span><b>${esc(o.customerName)}</b> received order #${esc(o.id.slice(0, 8))}</span><span class="conf">Received</span></div>`).join('')}</div>` : ''}
  <div class="panel"><h3>🕒 Latest orders</h3><div class="scroll"><table><tr><th>Order</th><th>Date</th><th>Customer</th><th>Items</th><th>Payment</th><th>Total</th><th>Status</th></tr>${recent || '<tr><td colspan="7" class="mut">No orders yet.</td></tr>'}</table></div></div>`;
}
function ordersTab() {
  const list = orders.filter((o) => S.filter === 'all' || o.status === S.filter);
  const count = (f) => orders.filter((o) => f === 'all' || o.status === f).length;
  const sp = stageProducts(list);
  const productsPanel = `<div class="panel"><h3>🛍️ Products ${S.filter === 'all' ? 'in all orders' : 'that are ' + STATUSES[S.filter].toLowerCase()} (${sp.reduce((a, x) => a + x.q, 0)})</h3>${sp.length ? `<div class="pgrid">${sp.map((x) => `<div class="pitem"><img src="${esc(x.p.image)}" alt=""><div><b>${esc(x.p.name)}</b><span class="mut">Qty ${x.q}${x.size ? ' · Size ' + esc(x.size) : ''}</span></div></div>`).join('')}</div>` : '<p class="mut">No products in this stage yet.</p>'}</div>`;
  return `<div class="tabs">${['all', ...Object.keys(STATUSES)].map((f) => `<button class="${S.filter === f ? 'on' : ''}" data-filter="${f}">${f === 'all' ? 'All' : STATUSES[f]} (${count(f)})</button>`).join('')}<button class="js-csv" style="margin-left:auto">⬇️ Download orders</button></div>` + stageBanner(S.filter, list.length) + productsPanel +
    (list.map((o) => {
      const next = { preparing: 'shipped', shipped: 'delivered' }[o.status];
      const msg = encodeURIComponent(`Hi ${o.customerName || ''}, your order ${o.id.slice(0, 8)} is now: ${STATUSES[o.status]}.`);
      return `<div class="panel oc o-${o.status}"><div class="oc-h"><div><b>#${esc(o.id.slice(0, 8))}</b> <span class="mut">${when(o.orderTime)}</span></div><span>${o.confirmedByCustomer ? '<span class="conf" style="margin:0 6px 0 0">🙋 Customer confirmed receipt</span>' : ''}<span class="badge ${o.status}">${STATUSES[o.status]}</span></span></div>
      <div class="oc-b"><div class="info"><h4>👤 Customer</h4>
          <div class="kv k-name"><span>Name</span><b>${esc(o.customerName || 'Unknown')}</b></div>
          <div class="kv k-mail"><span>Email</span><a href="mailto:${esc(o.email || '')}">${esc(o.email || '—')}</a></div>
          <div class="kv k-phone"><span>Phone</span><a href="tel:${esc(o.phone || '')}">${esc(o.phone || '—')}</a></div>
          <div class="kv k-loc"><span>Location</span><b>${esc(o.address || '—')}</b></div></div>
        <div class="info"><h4>🛒 Products</h4>${o.products.map((i) => { const p = getProduct(i.productId); return p ? `<div class="prod"><img src="${esc(p.image)}" alt=""><div><b class="pn">${esc(p.name)}</b><div class="chips"><span class="qchip">Qty ${i.quantity}</span>${i.size ? `<span class="schip">Size ${esc(i.size)}</span>` : ''}<span class="pchip">${money(p.priceCents * i.quantity)}</span></div></div></div>` : ''; }).join('')}</div>
        <div class="info"><h4>💳 Payment</h4>${o.payment ? esc(o.payment.method) + ' ' + esc(o.payment.detail) : '—'}<br>${o.payment ? payState(o) : ''}<br><b class="big">${money(o.totalCents)}</b></div></div>
      <div class="oc-f">${o.payment && o.payment.status !== 'paid' && o.status !== 'cancelled' ? `<button class="btn btn-ok" data-paid="${esc(o.id)}">💳 Mark as paid</button>` : ''}
        ${next ? `<button class="btn btn-p" data-adv="${esc(o.id)}" data-to="${next}">${next === 'shipped' ? '🚚 Mark as shipping' : '✅ Mark as delivered'}</button>` : ''}
        ${o.phone ? `<a href="https://wa.me/${o.phone.replace(/\D/g, '')}?text=${msg}" target="_blank" rel="noopener"><button class="btn btn-blue">💬 Notify on WhatsApp</button></a>` : ''}</div></div>`;
    }).join('') || emptyStage(S.filter));
}
function customers() {
  const q = (S.uq || '').toLowerCase();
  const all = getUsers();
  const me = currentUser()?.email;
  const shown = all.filter((u) => (S.ufilter === 'blocked' ? u.blocked : S.ufilter === 'admins' ? u.isAdmin : S.ufilter === 'customers' ? !u.isAdmin : true)
    && (!q || `${u.name} ${u.email} ${u.phone}`.toLowerCase().includes(q)));
  const count = (f) => all.filter(f).length;
  const rows = shown.map((u) => {
    const os = orders.filter((o) => o.email === u.email);
    const e = esc(u.email);
    const acts = u.email === me ? '<span class="mut">This is you</span>'
      : `${u.blocked ? `<button class="btn btn-p" data-unblock="${e}">✅ Unblock</button>` : `<button class="btn btn-bad" data-block="${e}">🚫 Block</button>`}
         <button class="btn" data-role="${e}" data-to="${u.isAdmin ? 'customer' : 'admin'}">${u.isAdmin ? '⬇️ Remove admin' : '⬆️ Make admin'}</button>
         <button class="btn btn-bad" data-udel="${e}">🗑️ Delete</button>`;
    return `<tr class="${u.blocked ? 'is-blocked' : ''}"><td><div class="who"><div class="av">${esc((u.name || '?')[0].toUpperCase())}</div><div><b>${esc(u.name)}</b>
      ${u.isAdmin ? ' <span class="badge shipped">Admin</span>' : ''}${u.isGuest ? ' <span class="badge">Guest</span>' : ''}${u.isGoogle ? ' <span class="badge shipped">Google</span>' : ''}${u.blocked ? ' <span class="badge cancelled">Blocked</span>' : ''}</div></div></td>
      <td>${e}<br>${esc(u.phone)}</td><td>${os.length}</td><td><b>${money(os.reduce((a, o) => a + o.totalCents, 0))}</b></td>
      <td>${u.blocked ? `<span class="mut">${esc(u.blockedReason || 'No reason given')}<br>${u.blockedAt ? when(u.blockedAt) : ''}</span>` : '<span class="badge delivered">Active</span>'}</td><td class="uacts">${acts}</td></tr>`;
  }).join('');
  const chip = (k, l, n) => `<button class="btn ${((S.ufilter || 'all') === k) ? 'btn-p' : ''}" data-ufilter="${k}">${l} (${n})</button>`;
  return `<div class="panel"><h3>🛡️ Users and access control</h3>
    <p class="mut" style="margin-top:0">Block anyone who misbehaves: a blocked person is signed out at once and cannot sign in, register again with that email, or place orders until you unblock them. Accounts are stored in this browser.</p>
    <div class="ufilters">${chip('all', 'All', all.length)} ${chip('customers', 'Customers', count((u) => !u.isAdmin))} ${chip('admins', 'Admins', count((u) => u.isAdmin))} ${chip('blocked', 'Blocked', count((u) => u.blocked))}
      <input class="js-usearch" type="search" placeholder="Search name, email or phone" value="${esc(S.uq || '')}"></div>
    <div class="scroll"><table><tr><th>User</th><th>Contact</th><th>Orders</th><th>Spent</th><th>Access</th><th>Control</th></tr>${rows || '<tr><td colspan="6" class="mut">No accounts match.</td></tr>'}</table></div></div>`;
}
// A small pop-up that asks why a person is being blocked
function askReason(name) {
  return new Promise((resolve) => {
    const ov = document.createElement('div');
    ov.className = 'sz-ov';
    ov.innerHTML = `<div class="sz-box" role="dialog" aria-label="Block user"><h3 style="margin-top:0">🚫 Block ${esc(name)}?</h3>
      <p class="mut">They will be signed out and cannot use the shop until you unblock them.</p>
      <label>Reason (shown to them when they try to sign in)</label><input class="js-reason" maxlength="80" placeholder="e.g. Fake orders / abusive messages" style="width:100%;box-sizing:border-box">
      <div style="margin-top:14px;display:flex;gap:8px;justify-content:flex-end"><button class="btn js-no">Cancel</button><button class="btn btn-bad js-yes">Block</button></div></div>`;
    document.body.append(ov);
    const done = (v) => { ov.remove(); resolve(v); };
    ov.querySelector('.js-reason').focus();
    ov.querySelector('.js-no').onclick = () => done(null);
    ov.querySelector('.js-yes').onclick = () => done(ov.querySelector('.js-reason').value);
    ov.addEventListener('click', (e) => { if (e.target === ov) done(null); });
  });
}
async function userAction(d) {
  let r;
  if (d.block) { const reason = await askReason(d.block); if (reason === null) return; r = blockUser(d.block, reason); if (!r.error) toast('🚫 User blocked'); }
  else if (d.unblock) { r = unblockUser(d.unblock); if (!r.error) toast('✅ User unblocked'); }
  else if (d.role) {
    if (!(await confirmDialog({ title: d.to === 'admin' ? 'Make this person an admin?' : 'Remove admin rights?', text: d.role, ok: 'Yes' }))) return;
    r = setUserRole(d.role, d.to); if (!r.error) toast('Role updated');
  } else if (d.udel) {
    if (!(await confirmDialog({ title: 'Delete this account?', text: `${d.udel} will be removed. Their past orders stay in the Orders list.`, ok: 'Delete account', danger: true }))) return;
    r = deleteUserByAdmin(d.udel); if (!r.error) toast('🗑️ Account deleted');
  }
  if (r?.error) toast('⚠️ ' + r.error);
  draw();
}
function visitors() {
  const rows = getVisitors().sort((a, b) => b.last - a.last).map((v) => `<tr><td>${v.who === 'Guest' ? '🕶️ Guest' : '✅ ' + esc(v.who)}</td><td>${when(v.first)}</td><td>${when(v.last)}</td><td>${v.count}</td><td>${esc(v.pages.join(', '))}</td></tr>`).join('');
  return `<div class="panel"><h3>👀 Site visitors (${getVisitors().length})</h3><div class="scroll"><table><tr><th>Visitor</th><th>First visit</th><th>Last visit</th><th>Page views</th><th>Pages seen</th></tr>${rows || '<tr><td colspan="5" class="mut">No visitors yet.</td></tr>'}</table></div></div>`;
}
// ---------- Products tab: add form, size editor and product list ----------
// ---------- Products tab: add, edit, stock and sizes ----------
const starOptions = (selected) => [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((n) => `<option value="${n}" ${n === selected ? 'selected' : ''}>${n} ★</option>`).join('');
const stockBadge = (n) => (n === 0 ? '<span class="badge cancelled">Out of stock</span>' : n <= 5 ? '<span class="badge">Low stock</span>' : '<span class="badge delivered">In stock</span>');
function productsTab() {
  const custom = loadFromStorage('customProducts', []);
  const sizeEdit = products.find((p) => p.id === S.editSizes);
  const edit = products.find((p) => p.id === S.editProduct);
  return `<div class="panel"><h3>➕ Add a product</h3><div class="fg">
      <div><label>Product name</label><input class="js-pn" placeholder="e.g. Kente shirt"></div>
      <div><label>Price (GH₵)</label><input class="js-pp" type="number" min="0" step="0.01" placeholder="0.00"></div>
      <div><label>Quantity available</label><input class="js-pq" type="number" min="0" step="1" value="10"></div>
      <div><label>Category</label><select class="js-pcat"><option value="">Auto (from keywords)</option>${CATEGORIES.map((c) => `<option>${c}</option>`).join('')}</select></div>
      <div><label>Rating (stars)</label><select class="js-ps">${starOptions(4.5)}</select></div>
      <div><label>Rating count</label><input class="js-pc" type="number" min="0" step="1" placeholder="e.g. 120"></div>
      <div><label>Keywords (comma separated)</label><input class="js-pk" placeholder="shirt, fashion"></div>
      <div><label>Upload image</label><input class="js-pf" type="file" accept="image/*"></div>
      <div><label>Or image path / link</label><input class="js-pi" placeholder="images/products/…"></div>
      <div class="span-all"><label class="check"><input type="checkbox" class="js-needsize"> This product needs a size (clothes, shoes…)</label>
        <div class="js-szwrap" hidden><label>Size chart: one size per line (Size, Chest, Waist, Hips)</label><textarea class="js-psz">${esc(sizesToText(DEFAULT_ROWS))}</textarea>
        <div class="mut">Customers see this as a table and tap a row to choose their size.</div></div></div>
    </div><button class="btn btn-p js-addp">➕ Add product</button></div>
    ${sizeEdit ? `<div class="panel"><h3>📏 Size chart for ${esc(sizeEdit.name)}</h3><label>One size per line: Size, Chest, Waist, Hips</label>
      <textarea class="js-szedit">${esc(sizesToText(getSizeChart(sizeEdit)))}</textarea>
      <button class="btn btn-p js-szsave">💾 Save sizes</button> <button class="btn js-szcancel">Cancel</button></div>` : ''}
    <div class="panel"><h3>📷 Real product photos</h3>
      <p class="mut" style="margin-top:0">Every product comes with a real photo. To change one, use the <b>📷 Photo</b> button in the table, or replace many at once here: name each file like the product (for example <b>rice-kurava.jpg</b>).</p>
      <input type="file" accept="image/*" multiple class="js-photo-bulk"> ${S.photoReport ? `<div class="ok" style="margin-top:8px">${S.photoReport}</div>` : ''}
      <p class="mut" style="margin-bottom:0">Photos added here are saved in <b>this browser</b>. For photos that every customer sees on every device, copy the image files into the <b>images/products</b> folder using the same file names.</p></div>
    <input type="file" accept="image/*" class="js-photo-one" hidden>
    <div class="panel"><h3>🛍️ All products (${products.length})</h3><div class="scroll"><table><tr><th>Product</th><th>Price</th><th>Stock (type or tap − +)</th><th>Needs size?</th><th>Actions</th></tr>${products.map((p) => {
      const mine = custom.some((c) => c.id === p.id), chart = getSizeChart(p), has = !!chart?.length, n = getStock(p.id);
      return `<tr><td><img class="pthumb" src="${esc(p.image)}" alt=""><b>${esc(p.name)}</b><br><span class="mut">${mine ? 'Added by you' : 'Original'} · ${esc(categoryOf(p))}</span></td><td>${money(p.priceCents)}</td>
        <td><div class="stock-ctl"><button class="btn mini" data-stock="${esc(p.id)}" data-d="-1" aria-label="One less">−</button><input class="js-stock" data-id="${esc(p.id)}" type="number" min="0" value="${n}" aria-label="Quantity available"><button class="btn mini" data-stock="${esc(p.id)}" data-d="1" aria-label="One more">+</button></div>${stockBadge(n)}</td>
        <td><button class="sw ${has ? 'on' : ''}" data-needsize="${esc(p.id)}" role="switch" aria-checked="${has}" aria-label="Needs size"><i></i></button>
          ${has ? `<div class="sz-row-tag">${chart.map((r) => esc(r.size)).join(' · ')}</div><button class="btn mini" data-sz="${esc(p.id)}">📏 Edit sizes</button>` : '<div class="mut">No sizes</div>'}</td>
        <td><button class="btn" data-photo="${esc(p.id)}" title="Add a real photo">📷 Photo</button> <button class="btn" data-editp="${esc(p.id)}">✏️ Edit</button> ${mine ? `<button class="btn btn-bad" data-del="${esc(p.id)}">🗑️ Remove</button>` : ''}</td></tr>`;
    }).join('')}</table></div></div>`;
}
// ---------- Real product photos ----------
// Tools to replace product photos
const norm = (s) => s.toLowerCase().replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const slugOf = (p) => (p.id.startsWith('x-') ? p.id.slice(2) : norm(p.image.split('/').pop()));
// Shrinks a photo so many of them fit in the browser's storage
async function photoToDataUrl(file, max = 600) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.78);
}
async function setPhoto(id, file) {
  let image;
  try { image = await photoToDataUrl(file); } catch (error) { return false; }
  const saved = loadFromStorage('productEdits', {});
  saved[id] = { ...(saved[id] || {}), image };
  saveToStorage('productEdits', saved);
  if (loadFromStorage('productEdits', {})[id]?.image !== image) return false;   // the browser storage is full
  products.find((p) => p.id === id).image = image;
  return true;
}
// Many photos at once: a file called shea-butter.jpg goes to the product with that name
async function bulkPhotos(files) {
  let done = 0; const missed = [];
  for (const file of files) {
    const n = norm(file.name);
    const p = products.find((x) => n === slugOf(x) || n === norm(x.name));
    if (p && (await setPhoto(p.id, file))) done++; else missed.push(file.name);
  }
  S.photoReport = `${done} photo${done === 1 ? '' : 's'} added.${missed.length ? ' Not matched or too big: ' + missed.map(esc).join(', ') : ''}`;
  draw(); toast(`📷 ${done} photo${done === 1 ? '' : 's'} added`);
}
// Changes only the stock number and badge of one row, so the page does not redraw or flash
function refreshStockRow(id) {
  const input = root.querySelector(`.js-stock[data-id="${id}"]`);
  if (!input) return;
  const n = getStock(id);
  input.value = n;
  input.closest('td').querySelector('.badge').outerHTML = stockBadge(n);
}
// Turn sizes on (default chart, then edit it) or off for one product
function toggleSizes(productId) {
  const product = products.find((p) => p.id === productId);
  if (getSizeChart(product)?.length) { saveSizeChart(productId, []); S.editSizes = null; toast('📏 Sizes turned off for ' + product.name); }
  else { saveSizeChart(productId, DEFAULT_ROWS); S.editSizes = productId; toast('📏 Sizes turned on. Adjust the chart below.'); }
}
// ---------- Edit a product: opens a window with all of its information ----------
function openEditModal(id) {
  const p = products.find((x) => x.id === id);
  const chart = getSizeChart(p) || [];
  const ov = document.createElement('div');
  ov.className = 'ov';
  ov.innerHTML = `<div class="modal wide" role="dialog" aria-modal="true"><h3 class="m-h">✏️ Edit product</h3><div class="fg">
      <div><label>Product name</label><input class="js-en" value="${esc(p.name)}"></div>
      <div><label>Price (GH₵)</label><input class="js-ep" type="number" min="0" step="0.01" value="${(p.priceCents / 100).toFixed(2)}"></div>
      <div><label>Quantity available</label><input class="js-eq" type="number" min="0" step="1" value="${getStock(id)}"></div>
      <div><label>Category</label><select class="js-ecat">${CATEGORIES.map((c) => `<option ${categoryOf(p) === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div><label>Rating (stars)</label><select class="js-es">${starOptions(p.rating.stars)}</select></div>
      <div><label>Rating count</label><input class="js-ec" type="number" min="0" step="1" value="${p.rating.count}"></div>
      <div class="span-all"><label>Keywords (comma separated)</label><input class="js-ek" value="${esc((p.keywords || []).join(', '))}"></div>
      <div class="span-all e-img"><img class="pthumb" src="${esc(p.image)}" alt=""><div style="flex:1"><label>Change image (upload, or paste a path / link)</label><input class="js-ef" type="file" accept="image/*"><input class="js-ei" value="${esc(p.image.startsWith('data:') ? '' : p.image)}" placeholder="images/products/…"></div></div>
      <div class="span-all"><label class="check"><input type="checkbox" class="js-eneed" ${chart.length ? 'checked' : ''}> This product needs a size</label>
        <div class="js-eszwrap" ${chart.length ? '' : 'hidden'}><label>Size chart: one size per line (Size, Chest, Waist, Hips)</label><textarea class="js-esz">${esc(sizesToText(chart.length ? chart : DEFAULT_ROWS))}</textarea></div></div></div>
    <div class="m-btns"><button type="button" class="btn js-ecancel">Cancel</button><button type="button" class="btn btn-p js-esave">💾 Save changes</button></div></div>`;
  document.body.append(ov);
  const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  ov.addEventListener('change', (e) => { if (e.target.matches('.js-eneed')) ov.querySelector('.js-eszwrap').hidden = !e.target.checked; });
  ov.addEventListener('click', async (e) => {
    if (e.target === ov || e.target.closest('.js-ecancel')) return close();
    if (!e.target.closest('.js-esave')) return;
    const q = (s) => ov.querySelector(s);
    const price = parseFloat(q('.js-ep').value);
    if (!q('.js-en').value.trim() || isNaN(price)) return toast('Enter a name and a price');
    let image = q('.js-ei').value.trim() || p.image;
    const file = q('.js-ef').files[0];
    if (file) {
      if (file.size > 400000) return toast('Image is over 400 KB. Use a smaller one.');
      image = await new Promise((done) => { const fr = new FileReader(); fr.onload = () => done(fr.result); fr.readAsDataURL(file); });
    }
    // Save the product details, the stock number and the sizes
    const change = { name: q('.js-en').value.trim(), priceCents: Math.round(price * 100), category: q('.js-ecat').value, image,
      rating: { stars: parseFloat(q('.js-es').value) || 0, count: parseInt(q('.js-ec').value) || 0 },
      keywords: q('.js-ek').value.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean) };
    Object.assign(p, change);
    const saved = loadFromStorage('productEdits', {}); saved[id] = change; saveToStorage('productEdits', saved);
    setStock(id, parseInt(q('.js-eq').value) || 0);
    const rows = parseSizeText(q('.js-esz').value);
    saveSizeChart(id, q('.js-eneed').checked ? (rows.length ? rows : DEFAULT_ROWS) : []);
    close(); draw(); toast('✅ ' + p.name + ' updated');
  });
}
function account() {
  return `<div class="panel"><h3>📇 Contact details</h3>${contactCards()}</div>
  <div class="panel"><h3>⚡ Instant payments</h3><p class="mut" style="margin-top:0">Visa, Mastercard and Mobile Money go through the shop server. Your Paystack secret key is pasted in <b>backend/config.js</b>, never on the website.</p>
    <button class="btn btn-blue js-checkpay">🔌 Check payment server</button><div class="js-payst" style="margin-top:10px"></div></div>
  <div class="panel"><h3>⚠️ Start fresh</h3><p class="mut" style="margin-top:0">Deletes every account, order, visitor record, cart and stock count saved in this browser, so you can start again. Products and photos are kept.</p><button class="btn btn-bad js-resetall">🧹 Erase all accounts and orders</button></div>
  <div class="panel"><h3>🔗 Quick links</h3><a href="settings.html"><button class="btn">⚙️ My settings and password</button></a> <a href="amazon.html"><button class="btn btn-blue">🛍️ Open customer platform</button></a></div>`;
}
const badge = (k) => ({ orders: orders.filter((o) => o.status === 'preparing').length, customers: getUsers().filter((u) => !u.isAdmin).length, visitors: getVisitors().length, products: products.length }[k] || 0);
function draw() {
  const cur = NAV.find((n) => n[0] === S.tab);
  root.innerHTML = `<div class="dash"><nav class="side">${NAV.map(([k, i, l]) => `<button class="${S.tab === k ? 'on' : ''}" data-tab="${k}"><span>${i}</span>${l}${badge(k) ? `<em class="nb">${badge(k)}</em>` : ''}</button>`).join('')}</nav>
    <section><div class="banner"><h2>${cur[1]} ${cur[2]}</h2><p>${cur[3]}</p></div>${{ overview, orders: ordersTab, customers, visitors, products: productsTab, account }[S.tab]()}</section></div>`;
}
root.addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if (d.block || d.unblock || d.role || d.udel) { userAction(d); return; }
  if (d.ufilter) { S.ufilter = d.ufilter; draw(); return; }
  if (t.classList.contains('js-resetall')) { resetAll(); return; }
  if (e.target.closest('.js-jump')) { jumpToFirst('.oc'); return; }
  const go = e.target.closest('[data-gostatus]');
  if (go) { S.tab = 'orders'; S.filter = go.dataset.gostatus; draw(); return; }
  if (d.tab) S.tab = d.tab;
  else if (d.filter) S.filter = d.filter;
  else if (t.classList.contains('js-csv')) { openExportDialog(orders.filter((o) => S.filter === 'all' || o.status === S.filter), 'Orders'); return; }
  else if (d.paid) { setPaymentStatus(d.paid, 'paid'); toast('💳 Payment marked as paid'); }
  else if (d.adv) { setOrderStatus(d.adv, d.to); toast(d.to === 'shipped' ? '🚚 Order moved to Shipping' : '✅ Order marked as delivered'); }
  else if (d.del) {
    saveToStorage('customProducts', loadFromStorage('customProducts', []).filter((p) => p.id !== d.del));
    const at = products.findIndex((p) => p.id === d.del); if (at > -1) products.splice(at, 1);
    toast('🗑️ Product removed');
  }
  else if (d.stock) { changeStock(d.stock, Number(d.d)); refreshStockRow(d.stock); toast('📦 Stock updated'); return; }
  else if (d.needsize) toggleSizes(d.needsize);
  else if (d.editp) { openEditModal(d.editp); return; }
  else if (d.photo) { S.photoFor = d.photo; root.querySelector('.js-photo-one').click(); return; }
  else if (d.sz) S.editSizes = d.sz;
  else if (t.classList.contains('js-szcancel')) S.editSizes = null;
  else if (t.classList.contains('js-szsave')) {
    saveSizeChart(S.editSizes, parseSizeText(root.querySelector('.js-szedit').value));
    S.editSizes = null; toast('📏 Size chart saved');
  }
  else if (t.classList.contains('js-addp')) { addProduct(); return; }
  else if (t.classList.contains('js-checkpay')) { checkPaymentServer(); return; }
  else return;
  draw();
});
// Asks the shop server whether payments are switched on
async function checkPaymentServer() {
  const box = root.querySelector('.js-payst');
  box.innerHTML = '<span class="mut">Checking…</span>';
  const r = await api('/api/payments/diagnose');
  const badge = (cls, text) => `<span class="badge ${cls}">${text}</span> `;
  if (r.unreachable) box.innerHTML = badge('cancelled', 'Server not running') + '<span class="mut">Start it with <b>node backend/server.js</b> and open the shop at http://localhost:3000.</span>';
  else if (!r.keySet) box.innerHTML = badge('', 'Server running, payments OFF') + '<span class="mut">Paste your Paystack secret key in <b>backend/config.js</b> and restart the server.</span>';
  else if (r.keyAccepted === false) box.innerHTML = badge('cancelled', 'Paystack rejected the key') + `<span class="mut">${esc(r.error)}. Check you pasted the <b>secret</b> key (sk_…) with no spaces, then restart the server.</span>`;
  else if (r.reachable === false) box.innerHTML = badge('cancelled', 'Cannot reach Paystack') + '<span class="mut">The server has no internet access to Paystack. Check your connection or firewall.</span>';
  else if (r.error) box.innerHTML = badge('', 'Paystack problem') + `<span class="mut">${esc(r.error)}</span>`;
  else box.innerHTML = badge('delivered', `Payments ON · ${r.mode} mode`) + `<span class="mut">Card: ${r.methods.card ? 'available' : 'off'} · Mobile Money: ${r.methods.momo ? 'available' : 'off'} · Cash on delivery: ${r.methods.cod ? 'available' : 'off'}</span>` + (r.mode === 'test' ? '<p class="mut">Test mode: no real money moves. Use MTN test number 055 123 498 7 and test card 4084 0840 8408 4081.</p>' : '');
}
// Typing a new stock number, or ticking "needs size" in the add form, reacts straight away
root.addEventListener('input', (e) => {
  if (e.target.matches('.js-usearch')) { S.uq = e.target.value; const pos = e.target.selectionStart; draw(); const i = root.querySelector('.js-usearch'); i.focus(); i.setSelectionRange(pos, pos); }
});
async function resetAll() {
  if (!(await confirmDialog({ title: 'Erase ALL accounts and orders?', text: 'This signs everyone out and deletes every account, order, visitor record, cart and stock count in this browser. Products and photos are kept. The default admin account is created again. This cannot be undone.', ok: 'Erase everything', danger: true }))) return;
  const r = resetEverything();
  if (r.error) return toast('⚠️ ' + r.error);
  location.href = 'login.html';
}
root.addEventListener('change', async (e) => {
  if (e.target.matches('.js-photo-one') && e.target.files[0]) {
    const ok = await setPhoto(S.photoFor, e.target.files[0]);
    toast(ok ? '📷 Photo saved' : 'That photo could not be saved (is the browser storage full?)'); draw(); return;
  }
  if (e.target.matches('.js-photo-bulk') && e.target.files.length) { await bulkPhotos([...e.target.files]); return; }
  if (e.target.matches('.js-stock')) { setStock(e.target.dataset.id, e.target.value); refreshStockRow(e.target.dataset.id); toast('📦 Stock updated'); }
  if (e.target.matches('.js-needsize')) root.querySelector('.js-szwrap').hidden = !e.target.checked;
});
async function addProduct() {
  const q = (s) => root.querySelector(s);
  const name = q('.js-pn').value.trim(), price = parseFloat(q('.js-pp').value);
  if (!name || isNaN(price)) return toast('Enter a name and a price.');
  let image = q('.js-pi').value.trim();
  const file = q('.js-pf').files[0];
  if (file) {
    if (file.size > 400000) return toast('Image is over 400 KB. Use a smaller one.');
    image = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); });
  }
  const list = loadFromStorage('customProducts', []);
  const product = { id: 'c-' + Date.now(), image: image || 'images/products/black-2-slot-toaster.jpg', name, rating: { stars: parseFloat(q('.js-ps').value) || 0, count: parseInt(q('.js-pc').value) || 0 }, priceCents: Math.round(price * 100), keywords: q('.js-pk').value.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean) };
  if (q('.js-pcat').value) product.category = q('.js-pcat').value;
  const rows = q('.js-needsize').checked ? parseSizeText(q('.js-psz').value) : [];
  if (rows.length) saveSizeChart(product.id, rows);
  setStock(product.id, parseInt(q('.js-pq').value) || 0);
  list.push(product);
  products.push(product);
  saveToStorage('customProducts', list);
  toast('✅ ' + name + ' added to the shop');
  draw();
}
draw();
