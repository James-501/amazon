// =====================================================================
//  PAYSTACK SETTINGS  (this file runs on the SERVER only, never in the browser)
// =====================================================================
//  1. Create an account at https://paystack.com and finish business verification.
//  2. Dashboard > Settings > API Keys & Webhooks > copy your SECRET key.
//  3. PASTE IT BETWEEN THE QUOTES BELOW.  (When you go live, replace it with your sk_live_ key.) It starts with sk_test_ (practice mode) or sk_live_ (real money).
//
//  Never put this key in the website files (scripts/, data/, html) and never share this file.
//  (You can also set it as an environment variable named PAYSTACK_SECRET_KEY instead.)
// =====================================================================
module.exports = {
  PAYSTACK_SECRET_KEY: 'sk_test_PASTE_YOUR_SECRET_KEY_HERE',   // <-- YOUR PAYSTACK SECRET KEY (test mode)
  // The public key is safe to show in a browser. This server does not need it (payments are started from here),
  // it is kept so you have both keys in one place.
  PAYSTACK_PUBLIC_KEY: 'pk_test_6d3cedf056a8d288025d2b24fc1abe730e25fab0',

  // Turn a payment method off here and customers see "Unavailable" and are offered another one.
  METHODS: { card: true, momo: true, cod: true },

  CURRENCY: 'GHS',                  // Ghana cedis
  PORT: 3000,                       // The shop opens at http://localhost:3000
  PUBLIC_URL: '',                   // Only if the shop has its own web address, e.g. 'https://myshop.com'
  ALLOWED_ORIGINS: [],              // Extra website addresses allowed to call this server (localhost is always allowed)
  PAYSTACK_BASE_URL: 'https://api.paystack.co'
};
