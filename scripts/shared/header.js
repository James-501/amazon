// ---------- Amazon header, account menu and footer (used on every page) ----------
import { currentUser, logout, trackVisit, ADMIN_EMAIL, ADMIN_WHATSAPP } from '../../data/auth.js';
import { calculateCartQuantity } from '../../data/cart.js';
import { applyTheme, isDark, toggleTheme } from '../utils/theme.js';
import { icon } from '../utils/icons.js';
applyTheme();

export function renderHeaderCartQuantity() {
  const cartQuantityElement = document.querySelector('.js-cart-quantity');
  if (cartQuantityElement) cartQuantityElement.textContent = calculateCartQuantity();
}
function runSearch(searchBar) {
  const searchTerm = searchBar.value.trim();
  window.location.href = searchTerm ? `amazon.html?search=${encodeURIComponent(searchTerm)}` : 'amazon.html';
}
function setupSearch() {
  const searchBar = document.querySelector('.js-search-bar');
  const searchButton = document.querySelector('.js-search-button');
  if (!searchBar || !searchButton) return;
  searchBar.value = new URLSearchParams(window.location.search).get('search') || '';
  searchButton.addEventListener('click', () => runSearch(searchBar));
  searchBar.addEventListener('keydown', (event) => { if (event.key === 'Enter') runSearch(searchBar); });
}
const STYLE = `
.amazon-header-right-section{width:auto!important;align-items:center;gap:4px;height:46px}
/* Every box in the header is 44px tall so they line up */
.amazon-header .header-link,.acct-btn{height:44px;box-sizing:border-box;display:inline-flex!important;align-items:center;padding:0 10px!important}
.amazon-header .orders-link{flex-direction:column;justify-content:center;align-items:flex-start}
.amazon-header .amazon-logo{margin-top:0!important;display:block}
.amazon-header-middle-section{align-items:center}
.amazon-header .search-bar{height:44px!important;box-sizing:border-box;margin:0;border-radius:8px 0 0 8px!important}
.amazon-header .search-button{height:44px!important;width:52px!important;box-sizing:border-box;margin:0;padding:0;display:flex;align-items:center;justify-content:center;border-radius:0 8px 8px 0!important}
.amazon-header .search-icon{height:22px!important;margin:0!important}
.amazon-header-middle-section{min-width:0}
.amazon-header .header-link,.acct-btn{border:1.5px solid rgba(255,255,255,.6)!important;border-radius:8px!important;margin:0 3px;transition:border-color .15s,background .15s}
.amazon-header .header-link:hover,.acct-btn:hover{border-color:#ff9900!important;background:rgba(255,153,0,.16)}
.amazon-header .search-bar{border:2px solid #febd69!important;border-right:none!important}
.amazon-header .search-button{border:2px solid #febd69!important}
.acct{position:relative}
.acct-btn{background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:14px;padding:6px 10px;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:6px;text-decoration:none}
.acct-btn .ic{filter:invert(1)}
.acct-menu{display:none;position:absolute;right:0;top:46px;background:#fff;color:#111;min-width:230px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.35);overflow:hidden;z-index:60}
.acct-menu.open{display:block}
.acct-menu a{display:flex;align-items:center;gap:10px;padding:11px 16px;color:#111;text-decoration:none;font-size:14px}
.acct-menu a:hover{background:#fff4e0}.acct-menu a.out{border-top:1px solid #eee;color:#b12704}
.acct-menu .who{padding:12px 16px;font-size:13px;color:#fff;background:linear-gradient(90deg,#232f3e,#007185)}
.ic{vertical-align:-4px}
.menu-btn{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;margin:0 6px 0 0;padding:0;border:1.5px solid rgba(255,255,255,.6);border-radius:8px;background:rgba(255,255,255,.06);cursor:pointer;flex:none;transition:border-color .15s,background .15s}
.menu-btn img{width:24px;height:24px;filter:invert(1)}.menu-btn:hover{border-color:#ff9900;background:rgba(255,153,0,.16)}.menu-btn:active{background:rgba(255,153,0,.35)}
.amazon-header-left-section{display:flex;align-items:center}
.checkout-header-left-section{display:flex;align-items:center;gap:6px}
.drw-ov{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:2000;opacity:0;visibility:hidden;transition:opacity .25s,visibility .25s}
.drw-ov.open{opacity:1;visibility:visible}
.drw{position:fixed;top:0;left:0;bottom:0;width:320px;max-width:86vw;background:#fff;color:#111;z-index:2001;transform:translateX(-102%);transition:transform .28s ease;display:flex;flex-direction:column;box-shadow:6px 0 28px rgba(0,0,0,.35);visibility:hidden}
.drw.open{transform:none;visibility:visible}
.drw-top{display:flex;align-items:center;gap:12px;padding:16px;background:linear-gradient(90deg,#232f3e,#007185);color:#fff}
.drw-av{width:42px;height:42px;border-radius:50%;background:#fff;color:#232f3e;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px;flex:none}
.drw-who{min-width:0;flex:1;font-size:13px}.drw-who b{display:block;font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.drw-who span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.9}
.drw-x{width:36px;height:36px;border:1.5px solid rgba(255,255,255,.6);border-radius:8px;background:transparent;color:#fff;font-size:20px;cursor:pointer;flex:none}.drw-x:hover{border-color:#ff9900;background:rgba(255,153,0,.2)}
.drw-body{flex:1;overflow:auto;padding:8px 0}
.drw h6{margin:12px 18px 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#6b7280}
.drw .mi{display:flex;align-items:center;gap:10px;padding:11px 14px;margin:3px 8px;border:1.5px solid transparent;border-left:4px solid transparent;border-radius:10px;color:#1f2937;text-decoration:none;font-size:15px;background:none;width:calc(100% - 16px);box-sizing:border-box;font-family:inherit;cursor:pointer;text-align:left}
.drw .mi:hover{background:#fff4e0;border-color:#f3d6a4}.drw .mi:active{background:#ffd9a0;border-color:#f0b95e}
.drw .mi.active{background:linear-gradient(90deg,#d8f0f5,#f2fbfd);border-color:#8fd0dc;border-left-color:#007185;color:#0b4f5c;font-weight:700}
.drw .mi .chev{margin-left:auto;font-style:normal;font-size:18px;opacity:.45}
.drw .mi.primary{background:#ffd814;border-color:#f0b800;font-weight:700;justify-content:center}.drw .mi.primary:hover{background:#f7ca00}
.drw .mi.out{color:#b12704}.drw .mi.out:hover{background:#fdeceb;border-color:#f0b4ac}.drw .mi.out:active{background:#f9cfca}
.drw .mi .pill{margin-left:auto;font-style:normal;font-size:11px;font-weight:700;padding:2px 8px;border-radius:99px;background:#e5e7eb;color:#374151}.drw .mi .pill.on{background:#16a34a;color:#fff}
.drw-foot{padding:12px 18px;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280}
html[data-theme="dark"] .drw{background:#151d26;color:#e5e7eb}html[data-theme="dark"] .drw .mi{color:#e5e7eb}
html[data-theme="dark"] .drw .mi:hover,html[data-theme="dark"] .drw .mi:active,html[data-theme="dark"] .drw .mi.active{background:#243240;border-color:#364454;color:#fff}
html[data-theme="dark"] .drw .mi.primary{background:#b88900;color:#fff;border-color:#8a6700}html[data-theme="dark"] .drw .mi.out{color:#fca5a5}
html[data-theme="dark"] .drw-foot{border-color:#2c3a46}html[data-theme="dark"] .drw h6{color:#9ca3af}
body.drw-lock{overflow:hidden}
@media (max-width:700px){.acct-label{display:none}}
.help{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:center;padding:22px 16px 28px;margin-top:24px;background:linear-gradient(90deg,#eaf5f8,#fff3df);border-top:1px solid #dbe5ea;color:#374151;font-size:15px}
.help>span{font-weight:700}
.chip{display:inline-flex;align-items:center;gap:8px;padding:8px 16px;border-radius:99px;text-decoration:none;font-weight:600;font-size:14px;border:1.5px solid;transition:transform .15s,box-shadow .15s}
.chip img{width:22px;height:22px}.chip:hover{transform:translateY(-2px);box-shadow:0 4px 10px rgba(0,0,0,.18)}
.chip.wa{color:#0b6b36;background:#e8f9ef;border-color:#8fd3ab}.chip.mail{color:#1d4ed8;background:#e8f1ff;border-color:#a9c6f5}
html[data-theme="dark"] .help{background:linear-gradient(90deg,#16222c,#2a2418);color:#e5e7eb;border-color:#2c3a46}
.size-btn{display:flex;align-items:center;gap:6px;margin-bottom:8px;height:38px;padding:0 12px;border:1.5px solid #cfd8e3;border-radius:8px;background:#f5f8fb;cursor:pointer;font:inherit;font-size:14px;color:#111}
.size-btn:hover{border-color:#007185}.size-btn.picked{background:#e6f6ef;border-color:#16a34a}
.sz-ov{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:200;display:flex;align-items:center;justify-content:center;padding:16px}
.sz-box{background:#fff;color:#111;border-radius:16px;padding:20px;max-width:480px;width:100%;max-height:92vh;overflow:auto}
.sz-box img.chart{width:100%;border-radius:8px;border:1px solid #ddd}
.sz-table{width:100%;border-collapse:collapse;margin:12px 0;font-size:14px}.sz-table th{background:#0b5d6b;color:#fff;padding:9px;text-align:left}.sz-table td{padding:9px;border-bottom:1px solid #e5e9f0}
.sz-row{cursor:pointer;transition:background .15s}.sz-row:hover{background:#fff4e0}.sz-row.on{background:#d1fae5;font-weight:700}
.sz-chip{min-width:56px;height:44px;border:2px solid #cfd8e3;border-radius:10px;background:#fff;cursor:pointer;font:inherit;font-weight:700;color:#111}
.sz-chip:hover{border-color:#007185}.sz-chip.on{background:#232f3e;color:#fff;border-color:#232f3e}`;
// A menu link. The page you are on is highlighted (active).
const here = location.pathname.split('/').pop() || 'amazon.html';
function menuItem(href, ic, text, cls = '') {
  return `<a href="${href}" class="mi ${cls} ${href === here ? 'active' : ''}">${icon(ic)} <span>${text}</span><i class="chev">›</i></a>`;
}
// Sign out lives only inside the side menu (and the footer link)
function signOutNow() { logout(); location.href = 'amazon.html'; }
const safe = (s) => String(s).replace(/[<>&"]/g, '');
// The slide-in side menu: sign in / sign out, shop, orders, settings, night mode
function buildDrawer(user) {
  const ov = document.createElement('div'); ov.className = 'drw-ov';
  const d = document.createElement('aside'); d.className = 'drw'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Menu'); d.setAttribute('aria-hidden', 'true');
  const top = user
    ? `<div class="drw-av">${safe(user.name[0] || '?').toUpperCase()}</div><div class="drw-who"><b>Hello, ${safe(user.name.split(' ')[0])}</b><span>${user.isAdmin ? 'Admin' : 'Customer'} · ${safe(user.email)}</span></div>`
    : `<div class="drw-av">${icon('user')}</div><div class="drw-who"><b>Hello, Guest</b><span>Sign in for the best experience</span></div>`;
  d.innerHTML = `<div class="drw-top">${top}<button type="button" class="drw-x" aria-label="Close menu">✕</button></div>
    <div class="drw-body">
      ${user ? '' : `<a href="login.html" class="mi primary">${icon('signin')} <span>Sign in / Create account</span></a>`}
      <h6>Shop</h6>${menuItem('amazon.html', 'shop', 'Shop (customer platform)')}${menuItem('amazon.html?cat=Wishlist', 'heart', 'My wishlist')}${user ? menuItem('orders.html', 'orders', 'My orders') : menuItem('orders.html', 'track', 'Track an order')}
      ${user?.isAdmin ? `<h6>Admin</h6>${menuItem('admin.html', 'admin', 'Admin platform')}` : ''}
      <h6>Account</h6>${user ? menuItem('settings.html', 'settings', 'Settings') : ''}${menuItem('help.html', 'help', 'Help Center')}
      <a href="#" class="mi js-theme">${icon(isDark() ? 'sun' : 'moon')} <span>Night mode</span><em class="pill ${isDark() ? 'on' : ''}">${isDark() ? 'ON' : 'OFF'}</em></a>
      ${user ? `<h6>Session</h6><a href="amazon.html" class="mi out js-signout">${icon('signout')} <span>Sign out</span></a>` : ''}
    </div><div class="drw-foot">Need help? WhatsApp +233 59 425 1418</div>`;
  document.body.append(ov, d);
  let opener = null;
  const open = (from) => { opener = from || null; ov.classList.add('open'); d.classList.add('open'); d.setAttribute('aria-hidden', 'false'); document.body.classList.add('drw-lock'); d.querySelector('.drw-x').focus(); };
  const close = () => { ov.classList.remove('open'); d.classList.remove('open'); d.setAttribute('aria-hidden', 'true'); document.body.classList.remove('drw-lock'); opener?.focus?.(); };
  ov.addEventListener('click', close);
  d.querySelector('.drw-x').addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && d.classList.contains('open')) close(); });
  d.querySelector('.js-signout')?.addEventListener('click', (e) => { e.preventDefault(); signOutNow(); });
  const themeItem = d.querySelector('.js-theme');
  themeItem.addEventListener('click', (e) => {
    e.preventDefault(); toggleTheme();
    const on = isDark(), pill = themeItem.querySelector('.pill');
    themeItem.querySelector('img').src = `images/icons/${on ? 'sun' : 'moon'}.svg`;
    pill.textContent = on ? 'ON' : 'OFF'; pill.classList.toggle('on', on);
  });
  // A link to the page you are already on just closes the menu
  d.querySelectorAll('a.mi.active').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); close(); }));
  return open;
}
function setupAccount() {
  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.append(style);
  const polish = document.createElement('link');
  polish.rel = 'stylesheet'; polish.href = 'styles/shared/polish.css';
  document.head.append(polish);
  const user = currentUser();
  const openMenu = buildDrawer(user);
  // The menu icon sits at the left of the Amazon logo box (shop header) and of the logo on the cart page
  const left = document.querySelector('.amazon-header-left-section, .checkout-header-left-section');
  if (left) {
    const mb = document.createElement('button');
    mb.type = 'button'; mb.className = 'menu-btn'; mb.title = 'Menu'; mb.setAttribute('aria-label', 'Open menu');
    mb.innerHTML = '<img src="images/icons/menu.svg" alt="">';
    mb.addEventListener('click', () => openMenu(mb));
    left.prepend(mb);
  }
  // A small account button at the right of the header also opens the side menu
  const right = document.querySelector('.amazon-header-right-section');
  if (right) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'acct-btn';
    b.innerHTML = `${icon(user ? 'user' : 'signin')} <span class="acct-label">${user ? safe(user.name.split(' ')[0]) : 'Sign in'}</span>`;
    b.addEventListener('click', () => openMenu(b));
    right.prepend(b);
  }
  // Footer at the bottom of every page: shop links, account, help and payment methods
  const shopCats = ['Fashion', 'Home & Kitchen', 'Appliances & Electronics', 'Sports & Outdoors', 'Beauty & Care', 'Groceries & Food'];
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `<button type="button" class="ft-top">Back to top</button>
    <div class="ft-main">
      <div class="ft-col"><h5>Shop</h5>${shopCats.map((c) => `<a href="amazon.html?cat=${encodeURIComponent(c)}">${c}</a>`).join('')}<a href="amazon.html?cat=Wishlist">♥ My wishlist</a></div>
      <div class="ft-col"><h5>Your account</h5>${user ? `<a href="orders.html">My orders</a><a href="settings.html">Settings</a><a href="amazon.html" class="js-ftso">Sign out</a>${user.isAdmin ? '<a href="admin.html">Admin platform</a>' : ''}` : '<a href="login.html">Sign in</a><a href="login.html">Create account</a>'}</div>
      <div class="ft-col"><h5><img src="images/icons/help.svg" alt="">Help</h5><a href="https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent('Hello, I need help.')}" target="_blank" rel="noopener"><img src="images/icons/whatsapp.svg" alt="">WhatsApp +233 59 425 1418</a>
        <a href="mailto:${ADMIN_EMAIL}"><img src="images/icons/email.svg" alt="">${ADMIN_EMAIL}</a><a href="orders.html"><img src="images/icons/track.svg" alt="">Track an order</a><a href="help.html">Help Center</a></div>
      <div class="ft-col"><h5>We accept</h5><div class="ft-pay">${[['mtn', 'MTN MoMo'], ['telecel', 'Telecel Cash'], ['airteltigo', 'AirtelTigo Money'], ['visa', 'Visa'], ['mastercard', 'Mastercard'], ['cod', 'Cash on delivery']].map(([id, name]) => `<a href="help.html?pay=${id}#payment" title="How to pay with ${name}">${name}</a>`).join('')}</div></div>
    </div>
    <div class="ft-copy">© ${new Date().getFullYear()} Amazon Shop · 🔒 Secure checkout · 📦 Tracked delivery</div>`;
  footer.querySelector('.js-ftso')?.addEventListener('click', (e) => { e.preventDefault(); signOutNow(); });
  footer.querySelector('.ft-top').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  document.body.append(footer);
  // Back-to-top button
  const top = document.createElement('button');
  top.className = 'to-top'; top.setAttribute('aria-label', 'Back to top'); top.textContent = '↑';
  top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  window.addEventListener('scroll', () => top.classList.toggle('show', window.scrollY > 300));
  document.body.append(top);
}
export function initHeader() {
  // Entrance motion plays only while the page first opens, never when you click
  document.documentElement.classList.add('intro');
  setTimeout(() => document.documentElement.classList.remove('intro'), 1200);
  const user = currentUser();
  // Admins must replace the default password before doing anything else
  if (user?.mustChange && !location.pathname.endsWith('settings.html')) { location.href = 'settings.html?force=1'; return; }
  trackVisit();
  setupAccount();
  renderHeaderCartQuantity();
  setupSearch();
}
