// ---------- Date helpers ----------
// dayjs is loaded once here and re-used by every other file,
// so no other file needs to import it directly.
import dayjs from 'https://unpkg.com/supersimpledev@8.5.0/dayjs/esm/index.js';

export { dayjs };

// Returns a dayjs date that is `days` days after today
export function addDaysFromToday(days) {
  return dayjs().add(days, 'days');
}

// e.g. "Monday, June 13" (used in checkout and tracking)
export function formatLongDate(date) {
  return dayjs(date).format('dddd, MMMM D');
}

// e.g. "June 13" (used in the orders page)
export function formatShortDate(date) {
  return dayjs(date).format('MMMM D');
}
