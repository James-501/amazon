// Password field with a show/hide eye, plus the "save password" popup
import { saveToStorage } from './storage.js';
export function passwordField(cls, label, autocomplete = 'current-password') {
  return `<label>${label}</label><div class="pw"><input class="${cls}" type="password" autocomplete="${autocomplete}">
    <button type="button" class="eye" aria-label="Show password" title="Show or hide password"><img src="images/icons/eye.svg" width="22" height="22" alt=""></button></div>`;
}
export function bindEyes(root) {
  root.addEventListener('click', (e) => {
    const eye = e.target.closest('.eye');
    if (!eye) return;
    const input = eye.previousElementSibling;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    eye.querySelector('img').src = show ? 'images/icons/eye-off.svg' : 'images/icons/eye.svg';
    eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });
}
export function offerSavePassword(email, password, name, done) {
  const ov = document.createElement('div');
  ov.className = 'ov';
  ov.innerHTML = `<div class="modal"><div class="big">🔐</div><h3>Save your password?</h3><p class="mut">Sign in faster next time. Pick where to keep it.</p>
    <button class="btn btn-go js-g">🌐 Save to Google / browser</button>
    <button class="btn btn-p js-d">💾 💾 Save on this device only</button>
    <button class="btn js-n">Not now</button><p class="mut js-s"></p></div>`;
  document.body.append(ov);
  const finish = (message) => {
    ov.querySelector('.js-s').textContent = message;
    setTimeout(() => { ov.remove(); done(); }, message ? 1500 : 0);
  };
  ov.querySelector('.js-g').onclick = async () => {
    let ok = false;
    try {
      if (window.PasswordCredential) { await navigator.credentials.store(new PasswordCredential({ id: email, password, name })); ok = true; }
    } catch (error) { ok = false; }
    finish(ok ? 'Your browser or Google will ask you to confirm saving it.' : 'This browser can’t save it automatically. Choose “Save” if it offers to remember your password.');
  };
  ov.querySelector('.js-d').onclick = () => { saveToStorage('savedLogin', { email, password }); finish('Saved on this device. Use it from the sign-in page.'); };
  ov.querySelector('.js-n').onclick = () => finish('');
}
