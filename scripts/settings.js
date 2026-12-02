import { currentUser, updateProfile, changePassword, deleteAccount } from '../data/auth.js';
import { passwordField, bindEyes, offerSavePassword } from './utils/password.js';
import { saveToStorage } from './utils/storage.js';
import { isDark, toggleTheme } from './utils/theme.js';
import { icon } from './utils/icons.js';
import { contactCards } from './utils/contact.js';
import { toast, confirmDialog } from './utils/dialog.js';
import { initHeader } from './shared/header.js';
const user = currentUser();
if (!user) location.href = 'login.html?next=settings.html';
initHeader();
const root = document.querySelector('.js-settings');
bindEyes(root);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const force = !!user?.mustChange;
function draw(msg = {}) {
  const u = currentUser();
  if (!u) return;
  const m = (k) => `<div class="${msg.ok ? 'ok' : 'err'}" style="margin-bottom:8px">${msg.k === k ? esc(msg.t) : ''}</div>`;
  root.innerHTML = `<div class="banner"><h2>${icon('settings', 26)} Settings</h2><p>Manage your information, appearance, password and account</p></div>
    ${force ? '<div class="panel"><b>Choose your own password to continue.</b><p class="mut">You signed in with the default admin password. Enter it as your current password, then set a new one.</p></div>' : `
    <form class="panel js-profile"><h3>${icon('user')} Your information</h3><label>Full name</label><input class="js-n" value="${esc(u.name)}"><label>Email</label><input class="js-e" type="email" value="${esc(u.email)}">
      <label>Phone / WhatsApp</label><input class="js-p" value="${esc(u.phone)}">${m('profile')}<button class="btn btn-p">${icon('check')} Save changes</button></form>
    <div class="panel"><h3>${icon(isDark() ? 'moon' : 'sun')} Appearance</h3><div class="switchrow"><div><b>Night mode <span class="pill ${isDark() ? 'on' : ''}">${isDark() ? 'ON' : 'OFF'}</span></b><div class="mut">A dark screen that is easier on the eyes at night.</div></div>
      <button class="sw js-theme ${isDark() ? 'on' : ''}" role="switch" aria-checked="${isDark()}" aria-label="Night mode"><i></i></button></div></div>`}
    <form class="panel js-pass"><h3>${icon('lock')} Change password</h3>${passwordField('js-cur', 'Current password')}${passwordField('js-new', 'New password', 'new-password')}${passwordField('js-conf', 'Confirm new password', 'new-password')}${m('pass')}<button class="btn btn-p">${icon('lock')} Change password</button></form>
    ${force ? '' : `<div class="panel"><h3>📞 Contact us</h3><p class="mut" style="margin-top:0">Questions about an order or payment? Reach us in one tap.</p>${contactCards()}</div>
    <div class="panel"><h3>${icon('signin')} Saved login</h3><p class="mut">Remove the login saved on this device.</p><button class="btn js-forget">🧹 Remove saved login</button></div>
    <form class="panel danger js-del"><h3>🗑️ Delete my account</h3><p class="mut">This removes your account, your information and your orders. It can’t be undone.</p>${passwordField('js-dp', 'Enter your password to confirm')}${m('del')}<button class="btn btn-bad">🗑️ Delete my account</button></form>`}`;
}
root.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = (s) => root.querySelector(s)?.value || '';
  if (e.target.matches('.js-profile')) {
    const r = updateProfile({ name: q('.js-n'), email: q('.js-e'), phone: q('.js-p') });
    draw({ k: 'profile', ok: !r.error, t: r.error || 'Your information was saved.' });
  } else if (e.target.matches('.js-pass')) {
    const next = q('.js-new');
    const r = changePassword(q('.js-cur'), next, q('.js-conf'));
    if (r.error) return draw({ k: 'pass', t: r.error });
    if (force) { const u = currentUser(); return offerSavePassword(u.email, next, u.name, () => { location.href = u.isAdmin ? 'admin.html' : 'amazon.html'; }); }
    draw({ k: 'pass', ok: true, t: 'Your password was changed.' });
  } else if (e.target.matches('.js-del')) {
    confirmDialog({ title: 'Delete your account?', text: 'This removes your account, information and orders. It can’t be undone.', ok: 'Delete my account', danger: true }).then((yes) => {
      if (!yes) return;
      const r = deleteAccount(q('.js-dp'));
      if (r.error) return draw({ k: 'del', t: r.error });
      location.href = 'amazon.html';
    });
  }
});
root.addEventListener('click', (e) => {
  const sw = e.target.closest('.js-theme');
  if (sw) {
    toggleTheme();
    sw.classList.toggle('on', isDark()); sw.setAttribute('aria-checked', isDark());
    const pill = root.querySelector('.switchrow .pill'); pill.textContent = isDark() ? 'ON' : 'OFF'; pill.classList.toggle('on', isDark());
  }
  const forget = e.target.closest('.js-forget');
  if (forget) {
    // The button itself turns green for a few seconds so you can see it worked
    saveToStorage('savedLogin', null); toast('Saved login removed from this device.');
    forget.classList.add('done'); forget.disabled = true; forget.textContent = '✅ Saved login removed';
    setTimeout(() => { forget.classList.remove('done'); forget.disabled = false; forget.textContent = '🧹 Remove saved login'; }, 3000);
  }
});
draw();
