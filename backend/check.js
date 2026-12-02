// ---------- Checks your Paystack setup. Run:  node backend/check.js ----------
const paystack = require('./paystack');

(async () => {
  const mode = paystack.mode();
  console.log('\nPaystack check\n--------------');
  if (mode === 'off') {
    console.log('✖ No secret key found. Paste it in backend/config.js (PAYSTACK_SECRET_KEY).');
    process.exit(1);
  }
  console.log(`✔ Secret key found (${mode} mode)`);
  try {
    await paystack.balance();
    console.log('✔ Paystack accepted the key');
  } catch (error) {
    if (!error.status) console.log('✖ Could not reach Paystack from this computer. Check your internet connection or firewall.');
    else console.log(`✖ Paystack answered: "${error.message}". Check you pasted the SECRET key (starts with sk_), with no spaces or extra characters.`);
    process.exit(1);
  }
  if (mode === 'test') {
    try {
      await paystack.initialize({ email: 'test@example.com', amount: 10000, currency: 'GHS', channels: ['card'] });
      console.log('✔ Card payments: Paystack created a test checkout page (GHS 100, nobody is charged)');
    } catch (error) {
      console.log(`✖ Card payments: Paystack answered "${error.message}". Check your Paystack account is set to Ghana and that card payments are enabled.`);
    }
  }
  console.log('\nTest mode tips');
  console.log('  Mobile Money: use the number 055 123 498 7 with MTN (no PIN or OTP). Real numbers do not receive prompts in test mode.');
  console.log('  Card: 4084 0840 8408 4081, CVV 408, any future expiry, PIN 0000, OTP 123456.\n');
})();
