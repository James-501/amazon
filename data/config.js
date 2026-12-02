// ---------- Instant payments (Visa, Mastercard, Mobile Money) ----------
// Two ways to take payments, the shop picks the best one automatically:
//  1. THE SHOP SERVER (best, safest): your SECRET key goes in backend/config.js and you start the shop with
//     `Start Shop.bat` (or `node backend/server.js`). The server confirms every payment with Paystack.
//  2. THE BROWSER (works without the server): Paystack's pop-up window, using the PUBLIC key below.
//     The public key is safe to keep here. Payments are not confirmed by a server, so check them in your Paystack dashboard.
export const PAYSTACK_PUBLIC_KEY = 'pk_test_6d3cedf056a8d288025d2b24fc1abe730e25fab0';   // test key. Use your pk_live_ key when you go live.
// Only needed if the shop server is on a different address than the website:
export const API_BASE = '';   // '' = same address as the website. Example: 'http://localhost:3000'

// ---------- Continue with Google ----------
// 1. Open https://console.cloud.google.com > APIs & Services > Credentials.
// 2. Create an "OAuth client ID" of type "Web application".
// 3. Add your site address (for example http://localhost:5500 or your https domain) under "Authorized JavaScript origins".
// 4. Paste the Client ID (ends with .apps.googleusercontent.com) between the quotes below.
export const GOOGLE_CLIENT_ID = '';

// ---------- SMS codes for "Forgot password" ----------
// A website cannot send SMS by itself. To send real codes, put the address of your own small server here.
// It will receive a POST with JSON { to: "<phone>", message: "<text>" } and should send the SMS
// (for example with Hubtel, Arkesel, mNotify or Twilio). Keep your SMS provider key on that server, never in this file.
// While this is empty the site runs in DEMO mode and shows the code on screen so you can test the steps.
export const SMS_ENDPOINT = '';
