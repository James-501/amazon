// ---------- localStorage helpers ----------
// Both the cart and the orders are saved with these two functions,
// so the try/catch logic only lives in one place.

export function loadFromStorage(key, fallback) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    // If nothing was saved yet (null) use the fallback value
    return saved ?? fallback;
  } catch (error) {
    // Corrupted JSON or storage blocked by the browser
    console.error(`Could not read "${key}" from storage:`, error);
    return fallback;
  }
}

export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Could not save "${key}" to storage:`, error);
  }
}
