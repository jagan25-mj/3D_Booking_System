import type { PriceBreakdown } from './model';

/**
 * Demo fee and tax rates. They reproduce the brief's sample transaction (₹3,000 subtotal →
 * ₹180 fee, ₹90 tax). Real convenience-fee and GST rules must be configured before production.
 */
export const CONVENIENCE_FEE_RATE = 0.06;
export const TAX_RATE = 0.03;
/** Demo promo codes: code -> fraction off the subtotal. */
export const DEMO_PROMOS: Record<string, number> = { DEMO10: 0.1 };

const round = (n: number) => Math.round(n);

export function priceBreakdown(
  lines: Array<{ seatId: string; label: string; price: number }>,
  currency = 'INR',
  promo: string | null = null,
): PriceBreakdown {
  const subtotal = lines.reduce((n, l) => n + l.price, 0);
  const off = promo ? DEMO_PROMOS[promo.trim().toUpperCase()] ?? 0 : 0;
  const discount = round(subtotal * off);
  const convenienceFee = round(subtotal * CONVENIENCE_FEE_RATE);
  const tax = round(subtotal * TAX_RATE);
  return {
    currency,
    lines,
    subtotal,
    convenienceFee,
    tax,
    discount,
    total: subtotal + convenienceFee + tax - discount,
    notes: [
      `Convenience fee: ${CONVENIENCE_FEE_RATE * 100}% of tickets (demo rate).`,
      `Taxes: ${TAX_RATE * 100}% of tickets (demo rate, not real GST rules).`,
      ...(promo && !off ? [`Code "${promo}" is not valid.`] : []),
    ],
  };
}

const formatters = new Map<string, Intl.NumberFormat>();
export function money(amount: number, currency = 'INR'): string {
  let f = formatters.get(currency);
  if (!f) {
    f = new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en', { style: 'currency', currency, maximumFractionDigits: 0 });
    formatters.set(currency, f);
  }
  return f.format(amount);
}

/** Splits a total into near-equal whole-rupee shares that add back up exactly. */
export function splitShares(total: number, people: number): number[] {
  const n = Math.max(1, Math.floor(people));
  const base = Math.floor(total / n);
  return Array.from({ length: n }, (_, i) => base + (i < total - base * n ? 1 : 0));
}
