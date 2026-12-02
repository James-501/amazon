// ---------- Sliding promo banner on the shop page ----------
const SLIDES = [
  { cls: 's1', icon: '🚚', title: 'Track every order', text: 'Follow it from preparing to shipping to delivered.', link: 'orders.html', cta: 'My orders' },
  { cls: 's2', icon: '📱', title: 'Pay with Mobile Money', text: 'MTN, Telecel and AirtelTigo are all supported.', link: '#products', cta: 'Start shopping' },
  { cls: 's3', icon: '📏', title: 'Find your perfect size', text: 'Open the size chart on any clothing item and tap your size.', link: '#products', cta: 'Browse clothing' },
  { cls: 's4', icon: '🛟', title: 'We are here to help', text: 'Chat with us on WhatsApp any time.', link: 'https://wa.me/233594251418', cta: 'Chat on WhatsApp' }
];
// Builds the slider and puts it just before the given element
export function initSlider(before) {
  if (!before) return;
  const el = document.createElement('div');
  el.className = 'slider';
  el.innerHTML = `<div class="slides">${SLIDES.map((s) => `<div class="slide ${s.cls}"><div class="big">${s.icon}</div><div><h2>${s.title}</h2><p>${s.text}</p>
      <a href="${s.link}" ${s.link.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>${s.cta} →</a></div></div>`).join('')}</div>
    <button class="sl-arrow sl-prev" aria-label="Previous slide">‹</button><button class="sl-arrow sl-next" aria-label="Next slide">›</button>
    <div class="sl-dots">${SLIDES.map((_, i) => `<button class="sl-dot" data-i="${i}" aria-label="Go to slide ${i + 1}"></button>`).join('')}</div>`;
  before.insertAdjacentElement('beforebegin', el);
  const track = el.querySelector('.slides'), dots = [...el.querySelectorAll('.sl-dot')];
  let index = 0, timer = null;
  const show = (i) => {
    index = (i + SLIDES.length) % SLIDES.length;
    track.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((d, n) => d.classList.toggle('on', n === index));
  };
  const play = () => { stop(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => show(index + 1), 5000); };
  const stop = () => clearInterval(timer);
  el.querySelector('.sl-prev').onclick = () => { show(index - 1); play(); };
  el.querySelector('.sl-next').onclick = () => { show(index + 1); play(); };
  dots.forEach((d) => { d.onclick = () => { show(Number(d.dataset.i)); play(); }; });
  el.addEventListener('mouseenter', stop); el.addEventListener('mouseleave', play);
  // Swipe left or right
  let startX = null;
  el.addEventListener('pointerdown', (e) => { startX = e.clientX; });
  el.addEventListener('pointerup', (e) => { if (startX !== null && Math.abs(e.clientX - startX) > 50) { show(index + (e.clientX < startX ? 1 : -1)); play(); } startX = null; });
  // "Start shopping" scrolls down to the products
  el.querySelectorAll('a[href="#products"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); before.scrollIntoView({ behavior: 'smooth' }); }));
  show(0); play();
}
