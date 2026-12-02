// ---------- Account recovery screens (in the style of Google's "Forgot password / Forgot email") ----------
// One flow for "Forgot email or password": find the account by email or phone, verify with a code,
// then see the account's email and choose Sign in or Reset password.
// Steps: find -> verify -> code -> (pick) -> newpw -> done
import { findAccounts, requestRecoveryCode, checkRecoveryCode, verifiedAccounts, resetPassword, ADMIN_WHATSAPP, ADMIN_EMAIL } from '../data/auth.js';
import { SMS_ENDPOINT } from '../data/config.js';
import { passwordField } from './utils/password.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STEPS = ['find', 'verify', 'code', 'pick', 'newpw', 'done'];
// The recovery state
export const R = { step: 'find', intent: 'both', id: '', accounts: [], email: '', phoneHint: '', demo: false, demoCode: '', sentAt: 0, password: '' };
// The login page gives us a way to redraw, and to continue after recovery
let hooks = { draw: () => {}, signIn: () => {}, useEmail: () => {} };
export const bindRecovery = (h) => { hooks = h; };
export function resetRecovery(intent = 'both') {
  Object.assign(R, { step: 'find', intent, id: '', accounts: [], email: '', phoneHint: '', demo: false, demoCode: '', sentAt: 0, password: '' });
}

const SUPPORT = () => `<p class="rc-help">Still stuck? Ask support on <a href="https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent('Hello, I need help recovering my account.')}" target="_blank" rel="noopener">WhatsApp</a>
  or by <a href="mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent('Help recovering my account')}">email</a>.</p>`;
const chip = (a) => `<div class="rc-chip"><span class="rc-av">${esc((a.name || a.email)[0].toUpperCase())}</span><span><b>${esc(a.name)}</b><small>${esc(a.email)}</small></span></div>`;
const back = (label = '← Back') => `<button type="button" class="rc-back" data-r="back">${label}</button>`;
const progress = () => {
  const at = Math.min(STEPS.indexOf(R.step), 4);
  return `<div class="rc-steps">${['Find', 'Verify', 'Code', 'Password'].map((n, i) => `<span class="${i <= Math.max(0, at - (at > 3 ? 1 : 0)) ? 'on' : ''}">${n}</span>`).join('')}</div>`;
};

// ---------- What each step looks like ----------
export function recoveryHTML() {
  switch (R.step) {
    case 'find': return `${progress()}<h3 class="rc-h">Forgot your email or password?</h3>
      <p class="rc-p">Enter your email, or the phone number linked to your account. Don’t remember your email? Use your phone number and we’ll show it to you.</p>
      <label>✉️ Email or 📱 phone number</label><input class="js-id" autocomplete="username" value="${esc(R.id)}" autofocus>
      <div class="rc-actions">${back('← Back to sign in')}<button class="btn btn-p">Next</button></div>${SUPPORT()}`;
    case 'verify': return `${progress()}<h3 class="rc-h">Verify it’s you</h3>${chip(R.accounts[0])}
      <p class="rc-p">To protect your account, we’ll send a 6-digit code to the phone ending in <b>${esc(R.accounts[0].phoneHint)}</b>.</p>
      <div class="rc-actions">${back()}<button type="button" class="btn btn-p" data-r="send">Send code</button></div>
      <div class="rc-alt"><button type="button" class="link" data-r="another">Try another way</button></div><div class="js-another" hidden>${SUPPORT()}</div>`;
    case 'code': return `${progress()}<h3 class="rc-h">Enter the code</h3><p class="rc-p">We sent a 6-digit code to the phone ending in <b>${esc(R.phoneHint)}</b>. It works for 5 minutes.</p>
      ${R.demo ? `<div class="notice">🧪 <b>Demo mode:</b> SMS is not connected yet, so your code is <b class="otp-demo">${R.demoCode}</b>.</div>` : ''}
      <label>🔢 6-digit code</label><input class="js-o" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="123456" autofocus>
      <div class="rc-actions">${back()}<button class="btn btn-p">Next</button></div>
      <div class="rc-alt"><button type="button" class="link" data-r="resend">Get a new code</button></div>`;
    case 'pick': return `${progress()}<h3 class="rc-h">We found your account</h3>
      <p class="rc-p">This is your email. Sign in with it, or choose a new password.</p>
      ${verifiedAccounts().map((a, i) => `<div class="rc-pick">${chip(a)}<div class="rc-pick-btns"><button type="button" class="btn" data-r="use" data-i="${i}">Sign in</button><button type="button" class="btn btn-p" data-r="reset" data-i="${i}">Reset password</button></div></div>`).join('')}
      <div class="rc-actions">${back('← Start again')}</div>`;
    case 'newpw': return `${progress()}<h3 class="rc-h">Create a new password</h3>${chip({ name: R.accounts.find((a) => a.email === R.email)?.name || R.email, email: R.email })}
      <p class="rc-p">Choose a strong password of at least 6 characters.</p>${passwordField('js-w', '🔒 New password', 'new-password')}${passwordField('js-c', '🔁 Confirm password', 'new-password')}
      <div class="rc-actions">${back()}<button class="btn btn-p">Save password</button></div>`;
    default: return `<div class="rc-done"><div class="rc-tick">✓</div><h3 class="rc-h">Password updated</h3><p class="rc-p">Your password was changed. You can use it to sign in now.</p>
      <button type="button" class="btn btn-p btn-full" data-r="finish">Continue</button></div>`;
  }
}

// ---------- Sending the code ----------
async function sendCode() {
  const r = requestRecoveryCode(R.id);
  if (r.error) return hooks.draw(r.error);
  R.sentAt = Date.now(); R.phoneHint = r.phoneHint; R.demo = !SMS_ENDPOINT; R.demoCode = r.code;
  if (SMS_ENDPOINT) {
    try {
      const res = await fetch(SMS_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: r.phone, message: `Your Amazon Shop code is ${r.code}. It works for 5 minutes.` }) });
      if (!res.ok) throw new Error('sms');
    } catch (error) { return hooks.draw('We could not send the SMS. Please try again or contact support.'); }
  }
  R.step = 'code'; hooks.draw('We sent you a code.', true);
}

// ---------- Buttons inside the recovery screens (returns true when it handled the click) ----------
export function recoveryClick(t) {
  const a = t.dataset.r;
  if (!a) return false;
  const picked = () => verifiedAccounts()[Number(t.dataset.i)];
  if (a === 'back') {
    const prev = { find: 'leave', verify: 'find', code: 'verify', pick: 'find', newpw: 'pick' }[R.step];
    if (prev === 'leave') hooks.useEmail(''); else { R.step = prev; hooks.draw(); }
  } else if (a === 'send') sendCode();
  else if (a === 'resend') {
    const wait = 30 - Math.floor((Date.now() - R.sentAt) / 1000);
    if (wait > 0) hooks.draw(`Please wait ${wait} seconds before asking for another code.`); else sendCode();
  } else if (a === 'another') { document.querySelector('.js-another').hidden = false; }
  else if (a === 'use') hooks.useEmail(picked().email);
  else if (a === 'reset') { R.email = picked().email; R.step = 'newpw'; hooks.draw(); }
  else if (a === 'finish') hooks.signIn(R.email, R.password);
  return true;
}

// ---------- Typing and pressing Next ----------
export function recoverySubmit(q) {
  if (R.step === 'find') {
    R.id = q('.js-id').trim();
    R.accounts = findAccounts(R.id).map((u) => ({ email: u.email, name: u.name, phoneHint: '••••' + String(u.phone).replace(/\D/g, '').slice(-3) }));
    if (!R.accounts.length) return hooks.draw('Couldn’t find your account. Check what you typed and try again.');
    R.step = 'verify'; return hooks.draw();
  }
  if (R.step === 'code') {
    const r = checkRecoveryCode(q('.js-o'));
    if (r.error) return hooks.draw(r.error);
    R.step = 'pick';
    return hooks.draw();
  }
  if (R.step === 'newpw') {
    const password = q('.js-w');
    const r = resetPassword(R.email, password, q('.js-c'));
    if (r.error) return hooks.draw(r.error);
    R.password = password; R.step = 'done'; return hooks.draw();
  }
}
