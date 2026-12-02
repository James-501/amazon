// ---------- Contact cards (WhatsApp and email) used on the Settings pages ----------
import { ADMIN_EMAIL, ADMIN_WHATSAPP } from '../../data/auth.js';
export function contactCards() {
  const wa = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent('Hello, I need help with my order.')}`;
  const mail = `mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent('Help with my order')}`;
  return `<div class="contact-grid">
    <a class="ccard wa" href="${wa}" target="_blank" rel="noopener"><img src="images/icons/whatsapp.svg" alt=""><span><b>WhatsApp</b><small>+233 59 425 1418</small><em>Tap to chat →</em></span></a>
    <a class="ccard mail" href="${mail}"><img src="images/icons/email.svg" alt=""><span><b>Email</b><small>${ADMIN_EMAIL}</small><em>Tap to write →</em></span></a></div>`;
}
