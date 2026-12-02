// ---------- Friendly messages and confirm boxes (instead of the browser's alert / confirm) ----------
export function toast(message) {
  let el = document.querySelector('.sx-toast');
  if (!el) { el = document.createElement('div'); el.className = 'sx-toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove('show'), 2600);
}
// Resolves to true (confirmed) or false (cancelled, Esc or click outside)
export function confirmDialog({ title, text = '', ok = 'OK', cancel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    const ov = document.createElement('div');
    ov.className = 'sx-ov';
    ov.innerHTML = `<div class="sx-dlg" role="dialog" aria-modal="true"><h3>${title}</h3><p>${text}</p>
      <div class="sx-btns"><button type="button" class="sx-btn js-no">${cancel}</button><button type="button" class="sx-btn ${danger ? 'danger' : 'primary'} js-yes">${ok}</button></div></div>`;
    document.body.append(ov);
    const close = (value) => { ov.remove(); document.removeEventListener('keydown', onKey); resolve(value); };
    const onKey = (e) => { if (e.key === 'Escape') close(false); };
    ov.addEventListener('click', (e) => {
      if (e.target === ov || e.target.closest('.js-no')) close(false);
      else if (e.target.closest('.js-yes')) close(true);
    });
    document.addEventListener('keydown', onKey);
    ov.querySelector('.js-yes').focus();
  });
}
