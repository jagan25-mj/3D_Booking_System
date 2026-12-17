import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { CURRENCIES } from '../lib/currency';
import { usePrefs } from '../lib/prefs';

const LINKS = [
  { to: '/explore', label: 'World map' },
  { to: '/stadiums', label: 'Stadiums' },
  { to: '/matches', label: 'Matches' },
  { to: '/players', label: 'Players' },
  { to: '/food', label: 'Food' },
];

export function Navbar() {
  const { currency, setCurrency, saved } = usePrefs();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const solid = scrolled || pathname !== '/';
  return (
    <header className={`fixed inset-x-0 top-0 z-[1000] transition ${solid ? 'border-b border-white/10 bg-night/80 backdrop-blur-xl' : 'bg-transparent'}`}>
      <nav className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-electric to-royal text-lg shadow-lg shadow-blue-500/40">🏟️</span>
          <span className="font-display text-lg font-semibold uppercase tracking-wider">
            Stadium<span className="text-volt">Seat</span>View
          </span>
        </Link>
        <div className="hidden flex-1 items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) => `rounded-full px-3.5 py-1.5 text-sm transition ${isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:text-white'}`}
            >
              {l.label}
            </NavLink>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <label className="sr-only" htmlFor="currency">Currency</label>
          <select
            id="currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="hidden rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm sm:block"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c} className="bg-slate-900">{c}</option>
            ))}
          </select>
          <Link to="/saved" className="relative rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm hover:bg-white/10" aria-label={`Saved (${saved.length})`}>
            ♥ <span className="hidden sm:inline">Saved</span>
            {saved.length > 0 && <span className="ml-1 rounded-full bg-gold px-1.5 text-xs font-bold text-slate-900">{saved.length}</span>}
          </Link>
          <a href="/stadium-3d.html" className="glow-btn hidden rounded-full px-4 py-1.5 text-sm font-semibold sm:inline-block">
            3D seat view
          </a>
          <button className="rounded-full border border-white/10 p-2 lg:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu">
            <span className="block h-0.5 w-5 bg-white" />
            <span className="mt-1 block h-0.5 w-5 bg-white" />
            <span className="mt-1 block h-0.5 w-5 bg-white" />
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-white/10 bg-night/95 lg:hidden">
            <div className="flex flex-col gap-1 p-4">
              {LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} className="rounded-xl px-3 py-2 text-slate-200 hover:bg-white/5">
                  {l.label}
                </NavLink>
              ))}
              <a href="/stadium-3d.html" className="rounded-xl px-3 py-2 text-volt hover:bg-white/5">3D seat view</a>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="mt-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm">
                {CURRENCIES.map((c) => (
                  <option key={c} value={c} className="bg-slate-900">Prices in {c}</option>
                ))}
              </select>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
