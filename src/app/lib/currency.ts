import { fetchJson } from './fetchJson';

/** Exchange rates from Frankfurter (European Central Bank reference rates, updated each working day). */
export interface Rates {
  base: string;
  date: string;
  rates: Record<string, number>;
}

export async function rates(base: string): Promise<Rates> {
  const r = await fetchJson<{ base: string; date: string; rates: Record<string, number> }>(
    `https://api.frankfurter.dev/v1/latest?base=${encodeURIComponent(base)}`,
    { ttlMs: 6 * 3600_000 },
  );
  return { base: r.base, date: r.date, rates: { ...r.rates, [r.base]: 1 } };
}

export function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: amount >= 100 ? 0 : 2 }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'AUD', 'JPY', 'CAD', 'BRL', 'MXN', 'IDR', 'MYR', 'NZD', 'KRW', 'CHF', 'SGD', 'ZAR'];
