import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

/** Preferences kept in this browser: display currency and saved stadiums / players. */
interface Prefs {
  currency: string;
  setCurrency: (c: string) => void;
  saved: string[];
  toggleSaved: (key: string) => void;
  isSaved: (key: string) => boolean;
}

const Ctx = createContext<Prefs | null>(null);

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

function guessCurrency(): string {
  const region = (navigator.language.split('-')[1] ?? '').toUpperCase();
  const byRegion: Record<string, string> = { IN: 'INR', GB: 'GBP', US: 'USD', AU: 'AUD', JP: 'JPY', CA: 'CAD', BR: 'BRL', MX: 'MXN', DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', NZ: 'NZD' };
  return byRegion[region] ?? 'USD';
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState<string>(() => load('pref:currency', guessCurrency()));
  const [saved, setSaved] = useState<string[]>(() => load('pref:saved', []));
  useEffect(() => {
    localStorage.setItem('pref:currency', JSON.stringify(currency));
  }, [currency]);
  useEffect(() => {
    localStorage.setItem('pref:saved', JSON.stringify(saved));
  }, [saved]);
  const value: Prefs = {
    currency,
    setCurrency,
    saved,
    toggleSaved: (k) => setSaved((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k])),
    isSaved: (k) => saved.includes(k),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs(): Prefs {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePrefs outside PrefsProvider');
  return v;
}
