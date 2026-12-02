# Shop server and payments (Paystack)

> The shop can also take Paystack payments **without** this server, through Paystack's pop-up window, using the public key in `data/config.js`. Running this server is better because it confirms every payment with Paystack before an order is placed.

This small server does two jobs:
1. **Serves the website** (so you open the shop at `http://localhost:3000`).
2. **Takes Visa, Mastercard and Mobile Money payments** through Paystack, using your secret key.

The secret key stays in this folder, on the server. The website never sees it. The server also blocks anyone from opening the `backend/` folder from a browser.

No packages to install. You only need **Node.js 18 or newer** (https://nodejs.org).

## 1. Connect Paystack (one time)
1. Create an account at https://paystack.com and complete the business verification for Ghana.
2. In the dashboard open **Settings > Preferences** and make sure **Card** and **Mobile Money** are enabled for Ghana (GHS).
3. Open **Settings > API Keys & Webhooks** and copy your **Secret Key**.
   - `sk_test_...` is practice mode: no real money moves. Use it first.
   - `sk_live_...` is real money. Use it once everything works.
4. Open **`backend/config.js`** and **paste the key between the quotes** next to `PAYSTACK_SECRET_KEY`.
   (Or set an environment variable called `PAYSTACK_SECRET_KEY`.)
5. Optional but recommended: in the same Paystack page set the **Webhook URL** to `https://YOUR-SHOP-ADDRESS/api/payments/webhook` (needs a public https address).

## Your test keys are already in `backend/config.js`
Test mode means no real money moves. When you are ready for real payments, replace the secret key with your `sk_live_...` key and restart the server.

## 2. Start the shop
```
node backend/server.js
```
Then open http://localhost:3000. The terminal says `Payments: ON (test mode)` when the key was found.
In the admin, **Settings > Check payment server** shows the same thing.

## Payment not working? Run the checker
```
node backend/check.js
```
It tells you in plain words whether the key was found, whether Paystack accepted it, and whether card payment can start. The most common causes are:
1. **The server is not running.** Run `node backend/server.js` and open `http://localhost:3000` (not the Live Server address).
2. **You changed `config.js` but did not restart the server.** Stop it (Ctrl+C) and start it again.
3. **Using a real phone number in test mode.** Test mode sends no prompts. Use the MTN test number **055 123 498 7** (no PIN or OTP).
4. **Real card in test mode.** Use the test card: **4084 0840 8408 4081**, CVV 408, any future expiry, PIN 0000, OTP 123456.
5. **Key problems.** Paste the *secret* key (starts with `sk_`), no spaces. `sk_test_` and `sk_live_` keys are different.
6. **Account settings.** The Paystack business must be set to Ghana, with Card and Mobile Money switched on.
In the admin, **Settings > Check payment server** shows the same answers.

## 3. Test without an account (pretend Paystack)
```
node backend/mock-paystack.js                     # terminal A
PAYSTACK_SECRET_KEY=sk_test_mock PAYSTACK_BASE_URL=http://localhost:4010 node backend/server.js   # terminal B
```
Mobile Money test numbers: a number ending in **0** is declined, ending in **1** asks for a code (`123456`), anything else is approved after about 6 seconds. On the card page use the "Pay (success)" or "Fail" buttons.

## How a payment works
- **Mobile Money:** the customer enters their number, the server asks Paystack to charge it, the customer's network sends a PIN prompt to their phone, and the website waits until the server confirms it.
- **Visa / Mastercard:** the customer is sent to Paystack's secure card page, then comes back to `payment.html`. The server confirms the payment with Paystack before the order is placed.
- The website only places an order after the **server** says the payment succeeded and the amount matches.
- Every payment is written to `backend/data/payments.json` (a simple record). The file is created automatically.
- If the server is not running, the customer can still place the order and pay by hand, or choose cash on delivery.

## Changing what customers can use
In `backend/config.js`, set `METHODS: { card: false }` to switch card payment off. Customers then see **Unavailable** and are offered the other methods.

## Using VS Code Live Server instead
Start this server anyway (port 3000). The website finds it by itself. If you use another port, set `API_BASE` in `data/config.js`.

## Good to know
- Prices are still stored in the website (in the browser), so the server trusts the order total it is sent and checks that Paystack received exactly that amount. Moving the product list to the server would be the next step for stricter protection.
- Keep `backend/config.js` private. Do not upload it to a public place.
- I could not test against your real Paystack account. The flows were tested against the pretend Paystack above; do a few practice payments in test mode first.
