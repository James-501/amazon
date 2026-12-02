// Accounts, roles, sign-in session, password reset and visitor tracking (saved in localStorage)
import { loadFromStorage, saveToStorage } from '../scripts/utils/storage.js';
export const ADMIN_EMAIL = 'jamesappiah501@gmail.com';
export const ADMIN_WHATSAPP = '233594251418';
// Default password every new admin must use to sign up (then replace with their own)
export const DEFAULT_ADMIN_PASSWORD = 'James@amazon';
// ---------- Fresh start ----------
// The first time this version opens in a browser, every account, order, visitor record and session is erased.
// (Shop products, photos and size charts are kept.) Change DATA_VERSION to wipe a browser again.
const DATA_VERSION = 'fresh-start-2';
const PERSONAL_KEYS = ['users', 'session', 'orders', 'visitors', 'cart', 'wishlist', 'savedLogin', 'recoveryOtp', 'guestEmail', 'visitorId', 'stock'];
if (loadFromStorage('dataVersion', null) !== DATA_VERSION) {
  PERSONAL_KEYS.forEach((k) => { try { localStorage.removeItem(k); } catch (e) { /* storage not available */ } });
  saveToStorage('dataVersion', DATA_VERSION);
}
const users = loadFromStorage('users', []);
const first = users.find((u) => u.email === ADMIN_EMAIL);
if (!first) {
  users.push({ email: ADMIN_EMAIL, name: 'James Appiah', phone: '+' + ADMIN_WHATSAPP, password: DEFAULT_ADMIN_PASSWORD, role: 'admin', isAdmin: true, mustChange: true });
} else if (first.password === 'admin123') {
  first.password = DEFAULT_ADMIN_PASSWORD; first.mustChange = true;
}
users.forEach((u) => { u.blocked = !!u.blocked; u.role = u.role || (u.isAdmin ? 'admin' : 'customer'); u.isAdmin = u.role === 'admin'; });
const saveUsers = () => saveToStorage('users', users);
saveUsers();
export const getUsers = () => users;
const digits = (s) => String(s || '').replace(/\D/g, '').slice(-9);
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function currentUser() {
  const email = loadFromStorage('session', null);
  const user = users.find((u) => u.email === email) || null;
  // A blocked person is signed out at once
  if (user?.blocked) { saveToStorage('session', null); return null; }
  return user;
}
export const blockedMessage = (u) => `This account has been blocked${u?.blockedReason ? ` (${u.blockedReason})` : ''}. Please contact support on WhatsApp or email.`;
export const isAdmin = () => !!currentUser()?.isAdmin;
export function login(email, password, role = 'customer') {
  const user = users.find((u) => u.email === email.trim().toLowerCase() && u.password && u.password === password);
  if (!user) return { error: 'Wrong email or password.' };
  if (user.blocked) return { error: blockedMessage(user) };
  if (role === 'admin' && !user.isAdmin) return { error: 'This is not an admin account. Use the Customer tab.' };
  saveToStorage('session', user.email);
  return { user };
}
// Guest: no password needed. The same guest account is reused on this browser so its orders stay visible.
export function loginGuest() {
  let email = loadFromStorage('guestEmail', null);
  let user = users.find((u) => u.email === email);
  if (!user) {
    email = `guest-${Math.random().toString(36).slice(2, 8)}@guest.local`;
    user = { email, name: 'Guest', phone: '', password: '', role: 'customer', isAdmin: false, mustChange: false, isGuest: true };
    users.push(user); saveUsers();
    saveToStorage('guestEmail', email);
  }
  if (user.blocked) return { error: blockedMessage(user) };
  saveToStorage('session', email);
  return { user };
}
// Google: called with the name and email Google gave us. Admins can never sign in this way.
export function loginWithGoogle({ email, name }) {
  email = String(email || '').trim().toLowerCase();
  if (!email) return { error: 'Google did not share an email address.' };
  let user = users.find((u) => u.email === email);
  if (user?.isAdmin) return { error: 'Admins must sign in with their password.' };
  if (user?.blocked) return { error: blockedMessage(user) };
  if (!user) {
    user = { email, name: name || email.split('@')[0], phone: '', password: '', role: 'customer', isAdmin: false, mustChange: false, isGoogle: true };
    users.push(user); saveUsers();
  }
  saveToStorage('session', email);
  return { user };
}
export function register({ name, email, phone, password, confirm, role = 'customer' }) {
  email = email.trim().toLowerCase();
  if (!name.trim()) return { error: 'Enter your full name.' };
  if (!EMAIL_OK.test(email)) return { error: 'Enter a valid email address.' };
  if (digits(phone).length < 9) return { error: 'Enter a valid phone number.' };
  if (password !== confirm) return { error: 'The passwords do not match.' };
  if (users.some((u) => u.email === email)) return { error: 'That email is already registered. Sign in instead.' };
  if (role === 'admin') {
    if (password !== DEFAULT_ADMIN_PASSWORD) return { error: 'New admins must sign up with the default admin password.' };
  } else if (password.length < 6) return { error: 'Use a password of at least 6 characters.' };
  const user = { email, name: name.trim(), phone: phone.trim(), password, role, isAdmin: role === 'admin', mustChange: role === 'admin' };
  users.push(user); saveUsers();
  saveToStorage('session', email);
  return { user };
}
export function logout() { saveToStorage('session', null); }
export function changePassword(current, next, confirm) {
  const user = currentUser();
  if (!user || user.password !== current) return { error: 'Your current password is not correct.' };
  if (next.length < 6) return { error: 'Use a new password of at least 6 characters.' };
  if (next !== confirm) return { error: 'The new passwords do not match.' };
  if (next === DEFAULT_ADMIN_PASSWORD) return { error: 'Choose your own password, not the default one.' };
  user.password = next; user.mustChange = false; saveUsers();
  return { ok: true };
}
export function updateProfile({ name, phone, email }) {
  const user = currentUser();
  email = email.trim().toLowerCase();
  if (!name.trim() || digits(phone).length < 9 || !EMAIL_OK.test(email)) return { error: 'Enter a valid name, phone number and email.' };
  if (email !== user.email && users.some((u) => u.email === email)) return { error: 'That email is already used by another account.' };
  const old = user.email;
  const all = loadFromStorage('orders', []);
  all.forEach((o) => { if (o.email === old) { o.email = email; o.customerName = name.trim(); } });
  saveToStorage('orders', all);
  Object.assign(user, { name: name.trim(), phone: phone.trim(), email }); saveUsers();
  saveToStorage('session', email);
  return { ok: true };
}
export function deleteAccount(password) {
  const user = currentUser();
  if (!user || user.password !== password) return { error: 'Your password is not correct.' };
  if (user.isAdmin && users.filter((u) => u.isAdmin).length < 2) return { error: 'You are the only admin. Add another admin before deleting this account.' };
  saveToStorage('orders', loadFromStorage('orders', []).filter((o) => o.email !== user.email));
  users.splice(users.indexOf(user), 1); saveUsers();
  saveToStorage('session', null);
  return { ok: true };
}
// Forgotten password: the person proves who they are with the email AND phone number on the account
// ---------- Account recovery (like Google): find the account, verify with a code, then choose a new password ----------
const OTP_MINUTES = 5, OTP_MAX_TRIES = 5;
const looksLikeEmail = (text) => text.includes('@');
// Finds accounts by email, or by phone number (one phone can belong to more than one account)
export function findAccounts(identifier) {
  const id = String(identifier || '').trim().toLowerCase();
  if (!id) return [];
  const found = looksLikeEmail(id) ? users.filter((u) => u.email === id) : users.filter((u) => digits(u.phone).length >= 9 && digits(u.phone) === digits(id));
  return found.filter((u) => !u.isGuest);
}
const publicInfo = (u) => ({ email: u.email, name: u.name, phoneHint: '••••' + digits(u.phone).slice(-3) });
// Makes a 6-digit code for the account(s) found. The page sends it by SMS (or shows it in demo mode).
export function requestRecoveryCode(identifier) {
  const accounts = findAccounts(identifier);
  if (!accounts.length) return { error: 'Couldn’t find your account. Check what you typed and try again.' };
  const withPhone = accounts.filter((u) => digits(u.phone).length >= 9);
  if (!withPhone.length) return { error: 'This account has no phone number saved, so we can’t send a code. Please contact support.' };
  const code = String(globalThis.crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  saveToStorage('recoveryOtp', { emails: withPhone.map((u) => u.email), code, expires: Date.now() + OTP_MINUTES * 60000, tries: 0, verified: false });
  return { code, phone: withPhone[0].phone, phoneHint: publicInfo(withPhone[0]).phoneHint };
}
// The person types the code they received
export function checkRecoveryCode(code) {
  const otp = loadFromStorage('recoveryOtp', null);
  if (!otp) return { error: 'Ask for a new code first.' };
  if (Date.now() > otp.expires) return { error: 'That code has expired. Ask for a new one.' };
  if (otp.tries >= OTP_MAX_TRIES) return { error: 'Too many wrong tries. Ask for a new code.' };
  if (String(code).trim() !== otp.code) {
    otp.tries++; saveToStorage('recoveryOtp', otp);
    return { error: `Wrong code. ${OTP_MAX_TRIES - otp.tries} tries left.` };
  }
  otp.verified = true; saveToStorage('recoveryOtp', otp);
  return { ok: true };
}
// Accounts the person may now recover (only after the code was verified)
export function verifiedAccounts() {
  const otp = loadFromStorage('recoveryOtp', null);
  if (!otp?.verified || Date.now() > otp.expires) return [];
  return otp.emails.map((e) => users.find((u) => u.email === e)).filter(Boolean).map(publicInfo);
}
// Choose a new password. Only works after the code was verified for this account.
export function resetPassword(email, next, confirm) {
  const user = verifiedAccounts().find((a) => a.email === String(email).toLowerCase()) && users.find((u) => u.email === String(email).toLowerCase());
  if (!user) return { error: 'Verify the code we sent you first.' };
  if (next.length < 6) return { error: 'Use a password of at least 6 characters.' };
  if (next !== confirm) return { error: 'The passwords do not match.' };
  if (next === DEFAULT_ADMIN_PASSWORD && user.isAdmin) return { error: 'Choose your own password, not the default one.' };
  user.password = next; user.mustChange = false; saveUsers();
  saveToStorage('recoveryOtp', null);
  // A login saved on this device must follow the new password, or it would fill in the old one
  const saved = loadFromStorage('savedLogin', null);
  if (saved && saved.email === user.email) saveToStorage('savedLogin', { ...saved, password: next });
  return { ok: true };
}
// ---------- Visitors ----------
export function trackVisit() {
  const user = currentUser();
  if (user?.isAdmin) return;
  let id = loadFromStorage('visitorId', null);
  if (!id) { id = 'V' + Math.random().toString(36).slice(2, 8).toUpperCase(); saveToStorage('visitorId', id); }
  const visitors = loadFromStorage('visitors', {});
  const v = visitors[id] || { id, first: Date.now(), count: 0, pages: [] };
  v.count++; v.last = Date.now();
  v.who = user ? `${user.name} (${user.email})` : 'Guest';
  const page = location.pathname.split('/').pop() || 'amazon.html';
  if (!v.pages.includes(page)) v.pages.push(page);
  visitors[id] = v;
  saveToStorage('visitors', visitors);
}
export const getVisitors = () => Object.values(loadFromStorage('visitors', {}));

// ---------- Admin controls: block, unblock, delete, change role, reset everything ----------
const adminOnly = () => (currentUser()?.isAdmin ? null : { error: 'Only an admin can do this.' });
const find = (email) => users.find((u) => u.email === String(email).toLowerCase());
const lastAdmin = (u) => u.isAdmin && users.filter((x) => x.isAdmin && !x.blocked).length < 2;
export function blockUser(email, reason = '') {
  const no = adminOnly(); if (no) return no;
  const u = find(email);
  if (!u) return { error: 'Account not found.' };
  if (u.email === currentUser().email) return { error: 'You cannot block your own account.' };
  if (lastAdmin(u)) return { error: 'You cannot block the last admin.' };
  Object.assign(u, { blocked: true, blockedReason: String(reason).trim(), blockedAt: Date.now() }); saveUsers();
  return { ok: true };
}
export function unblockUser(email) {
  const no = adminOnly(); if (no) return no;
  const u = find(email);
  if (!u) return { error: 'Account not found.' };
  Object.assign(u, { blocked: false, blockedReason: '', blockedAt: null }); saveUsers();
  return { ok: true };
}
export function deleteUserByAdmin(email) {
  const no = adminOnly(); if (no) return no;
  const u = find(email);
  if (!u) return { error: 'Account not found.' };
  if (u.email === currentUser().email) return { error: 'You cannot delete your own account here. Use Settings.' };
  if (lastAdmin(u)) return { error: 'You cannot delete the last admin.' };
  users.splice(users.indexOf(u), 1); saveUsers();
  return { ok: true };
}
export function setUserRole(email, role) {
  const no = adminOnly(); if (no) return no;
  const u = find(email);
  if (!u) return { error: 'Account not found.' };
  if (u.email === currentUser().email) return { error: 'You cannot change your own role.' };
  if (role === 'customer' && lastAdmin(u)) return { error: 'You cannot remove the last admin.' };
  if (role === 'admin' && u.isGuest) return { error: 'A guest cannot be an admin.' };
  u.role = role; u.isAdmin = role === 'admin'; saveUsers();
  return { ok: true };
}
// Erases every account, order, visitor and session in this browser (the default admin is created again on reload)
export function resetEverything() {
  const no = adminOnly(); if (no) return no;
  PERSONAL_KEYS.forEach((k) => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } });
  saveToStorage('dataVersion', DATA_VERSION);
  return { ok: true };
}
