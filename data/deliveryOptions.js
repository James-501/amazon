import { addDaysFromToday } from '../scripts/utils/date.js';

export const deliveryOptions = [{
  id: '1',
  deliveryDays: 7,
  priceCents: 0
}, {
  id: '2',
  deliveryDays: 3,
  priceCents: 499
}, {
  id: '3',
  deliveryDays: 1,
  priceCents: 999
}];

// Find a delivery option by id.
// Falls back to the first (free) option if the id is unknown.
export function getDeliveryOption(deliveryOptionId) {
  return deliveryOptions.find((option) => option.id === deliveryOptionId)
    || deliveryOptions[0];
}

// The date a package will arrive if this option is chosen today
export function calculateDeliveryDate(deliveryOption) {
  return addDaysFromToday(deliveryOption.deliveryDays);
}
