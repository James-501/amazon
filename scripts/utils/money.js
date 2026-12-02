// ---------- Money helpers ----------
// All prices are stored in cents (integers) to avoid floating-point errors.

// 1090 -> "10.90". Math.round makes sure we never get values like 10.899999.
export function formatCurrency(priceCents) {
  return (Math.round(priceCents) / 100).toFixed(2);
}

// 1090 -> "GH₵10.90" (used when we want the dollar sign included)
export function formatPrice(priceCents) {
  return `GH₵${formatCurrency(priceCents)}`;
}
