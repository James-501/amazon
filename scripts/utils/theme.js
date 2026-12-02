// Night mode (saved in the browser, applied on every page)
import { loadFromStorage, saveToStorage } from './storage.js';
export const isDark = () => loadFromStorage('theme', 'light') === 'dark';
export function applyTheme() {
  const dark = isDark();
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  let link = document.getElementById('dark-css');
  if (dark && !link) {
    link = document.createElement('link');
    link.id = 'dark-css'; link.rel = 'stylesheet'; link.href = 'styles/shared/dark.css';
    document.head.append(link);
  } else if (!dark && link) link.remove();
}
export function toggleTheme() { saveToStorage('theme', isDark() ? 'light' : 'dark'); applyTheme(); return isDark(); }
