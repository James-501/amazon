// ---------- Sign in / create account / forgot password ----------
import { login, loginGuest, loginWithGoogle, register, currentUser, logout } from '../data/auth.js';
import { GOOGLE_CLIENT_ID } from '../data/config.js';
import { passwordField, bindEyes, offerSavePassword } from './utils/password.js';
import { R, bindRecovery, resetRecovery, recoveryHTML, recoveryClick, recoverySubmit } from './recovery.js';
import { loadFromStorage } from './utils/storage.js';
import { initHeader } from './shared/header.js';
initHeader();

const box = document.querySelector('.js-auth');
bindEyes(box);
const next = new URLSearchParams(location.search).get('next');
// role: customer | admin    mode: login | register | forgot    step: used by the 2-step password reset
const S = { role: 'customer', mode: 'login', step: 1, v: {} };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Where to go after signing in
function dest(user) {
  if (user.mustChange) return 'settings.html?force=1';
  if (/^[\w-]+\.html$/.test(next || '')) return next;
  return user.isAdmin && S.role === 'admin' ? 'admin.html' : 'amazon.html';
}

// The recovery screens redraw this page and sign the person in when they finish
bindRecovery({
  draw: (msg, ok) => draw(msg, ok),
  // "Sign in" on a found account, or "back": go to the sign-in form with that email filled in
  useEmail: (email) => { S.mode = 'login'; S.v = { email }; draw(); },
  // After a new password: sign in with it, which proves it works
  signIn: (email, password) => {
    const signed = login(email, password, 'customer');
    if (signed.error) { S.mode = 'login'; S.v = { email }; return draw('Password updated. Sign in with your new password.', true); }
    S.role = signed.user.isAdmin ? 'admin' : 'customer';
    location.href = dest(signed.user);
  }
});

// ---------- Forms ----------
function forms() {
  const v = S.v;
  const email = `<label>✉️ Email</label><input class="js-e" type="email" autocomplete="username" value="${esc(v.email)}">`;
  if (S.mode === 'forgot') return recoveryHTML();
  if (S.mode === 'register') {
    return `<h3>Create ${S.role === 'admin' ? 'an admin' : 'a customer'} account</h3>
      <label>👤 Full name</label><input class="js-n" autocomplete="name" value="${esc(v.name)}">${email}
      <label>📱 Phone / WhatsApp</label><input class="js-p" autocomplete="tel" value="${esc(v.phone)}">
      ${S.role === 'admin' ? '<div class="notice">🔐 Admins sign up with the default admin password, then choose their own right after signing in.</div>' : ''}
      ${passwordField('js-w', S.role === 'admin' ? '🔒 Admin default password' : '🔒 Password', 'new-password')}${passwordField('js-c', '🔁 Confirm password', 'new-password')}
      <button class="btn btn-p btn-full">Create account</button><div class="auth-links"><button type="button" class="alink reg" data-mode="login">← I already have an account</button></div>`;
  }
  // Sign in. Guest and Google are for customers only; admins always use their password.
  const extras = S.role === 'customer' ? `<div class="divider">or</div>
    <button type="button" class="gbtn js-google"><img src="images/icons/google.svg" alt="">Continue with Google</button>
    <button type="button" class="gbtn guest js-guest">👤 Continue as guest</button>`
    : '<div class="notice">🔐 Admin access: sign in with your admin email and password.</div>';
  return `<h3>Sign in as ${S.role === 'admin' ? 'admin' : 'a customer'}</h3>${email}${passwordField('js-w', '🔒 Password')}
    <button class="btn btn-p btn-full">Sign in</button>
    <div class="auth-links"><button type="button" class="alink forgot" data-mode="forgot">🔑 Forgot email or password?</button><button type="button" class="alink reg" data-mode="register">✨ New here? Create account</button></div>${extras}`;
}

// ---------- Page ----------
function draw(msg = '', ok = false) {
  const u = currentUser();
  if (u) {
    box.innerHTML = `<div class="panel"><h2>You’re signed in</h2><p>${esc(u.name)} · ${esc(u.email)} (${u.isAdmin ? 'Admin' : 'Customer'})</p>
      <a href="amazon.html"><button class="btn btn-p btn-full">Customer platform</button></a> ${u.isAdmin ? '<a href="admin.html"><button class="btn btn-p btn-full">Admin platform</button></a>' : ''}
      <button class="btn btn-full js-out">Sign out</button></div>`;
    return;
  }
  const tabs = S.mode === 'forgot' ? '' : `<div class="roles">${[['customer', '🛍️ Customer'], ['admin', '🛠️ Admin']].map(([r, l]) => `<button type="button" class="r-${r} ${S.role === r ? 'on' : ''}" data-role="${r}">${l}</button>`).join('')}</div>`;
  const H = { login: ['👋 Welcome back', 'Sign in to continue'], register: ['✨ Create your account', 'It only takes a minute'], forgot: ['🔑 Account recovery', 'Get back into your account'] }[S.mode];
  box.innerHTML = `<div class="card auth role-${S.role}"><div class="hero"><div class="big">${H[0]}</div><div>${H[1]}</div></div><div class="cb">${tabs}<form>${forms()}<div class="${ok ? 'ok' : 'err'}" style="margin:8px 0">${esc(msg)}</div></form></div></div>`;
}

// ---------- Saved login: shown only when the email or password box is clicked ----------
function hideSaved() { box.querySelectorAll('.saved-pop').forEach((p) => p.remove()); }
function showSaved(input) {
  const saved = loadFromStorage('savedLogin', null);
  if (!saved || S.mode !== 'login' || box.querySelector('.saved-pop')) return;
  const pop = document.createElement('div');
  pop.className = 'saved-pop';
  pop.innerHTML = `<button type="button" class="saved-item"><span>🔑</span><span><b>Use saved login</b><br><small>${esc(saved.email)}</small></span></button>`;
  (input.closest('.pw') || input).insertAdjacentElement('afterend', pop);
}
box.addEventListener('focusin', (e) => { if (e.target.matches('.js-e, .js-w')) showSaved(e.target); });
document.addEventListener('mousedown', (e) => { if (!e.target.closest('.saved-pop, .js-e, .js-w')) hideSaved(); });

// ---------- Continue with Google (needs GOOGLE_CLIENT_ID in data/config.js) ----------
let googleReady = false;
if (GOOGLE_CLIENT_ID) {
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client'; s.onload = () => { googleReady = true; };
  document.head.append(s);
}
function googleSignIn() {
  if (!GOOGLE_CLIENT_ID) return draw('Google sign-in is not switched on yet. The shop owner must add a Google Client ID in data/config.js.');
  if (!googleReady) return draw('Google is still loading. Please try again in a moment.');
  // Opens Google’s own window where the customer picks a Gmail account
  window.google.accounts.oauth2.initTokenClient({
    client_id: GOOGLE_CLIENT_ID, scope: 'openid email profile',
    callback: async (resp) => {
      if (resp.error) return draw('Google sign-in was cancelled.');
      try {
        const info = await (await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + resp.access_token } })).json();
        const r = loginWithGoogle({ email: info.email, name: info.name });
        if (r.error) return draw(r.error);
        location.href = dest(r.user);
      } catch (error) { draw('Google sign-in failed. Please try again.'); }
    }
  }).requestAccessToken({ prompt: 'select_account' });
}

// ---------- Clicks and form submits ----------
box.addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) return;
  if (S.mode === 'forgot' && recoveryClick(t)) return;
  if (t.dataset.role) { S.role = t.dataset.role; draw(); }
  else if (t.dataset.mode) { S.mode = t.dataset.mode; if (S.mode === 'forgot') resetRecovery(); draw(); }
  else if (t.classList.contains('js-out')) { logout(); draw(); }
  else if (t.classList.contains('js-guest')) { location.href = dest(loginGuest().user); }
  else if (t.classList.contains('js-google')) googleSignIn();
  else if (t.classList.contains('saved-item')) {
    const s = loadFromStorage('savedLogin', null);
    box.querySelector('.js-e').value = s.email; box.querySelector('.js-w').value = s.password;
    hideSaved();
  }
});
box.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = (s) => box.querySelector(s)?.value || '';
  if (S.mode !== 'forgot') S.v = { email: q('.js-e'), name: q('.js-n'), phone: q('.js-p') };
  if (S.mode === 'forgot') { recoverySubmit(q); return; }
  if (S.mode === 'register') {
    const password = q('.js-w');
    const r = register({ name: S.v.name, email: S.v.email, phone: S.v.phone, password, confirm: q('.js-c'), role: S.role });
    if (r.error) return draw(r.error);
    // Admins pick their own password first (settings page); customers get the save-password popup now
    if (r.user.mustChange) { location.href = dest(r.user); return; }
    return offerSavePassword(r.user.email, password, r.user.name, () => { location.href = dest(r.user); });
  }
  const r = login(S.v.email, q('.js-w'), S.role);
  if (r.error) return draw(r.error);
  location.href = dest(r.user);
});
draw();
