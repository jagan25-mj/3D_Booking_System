import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { StadiumMap } from '../components/StadiumMap';
import { Chip } from '../components/ui';
import { WikiImage } from '../components/WikiImage';
import { SPORTS, sportById, type SportId } from '../data/sports';
import { COUNTRY_INFO, STADIUMS, type Stadium } from '../data/stadiums';
import { geocode, haversineKm, myLocation, type LatLng, type Place } from '../lib/geo';
import { engineUrl } from '../lib/links';

const CAPACITY = [
  { v: 0, label: 'Any size' },
  { v: 10000, label: '10,000+' },
  { v: 30000, label: '30,000+' },
  { v: 50000, label: '50,000+' },
  { v: 80000, label: '80,000+' },
];

const CONTINENTS = [...new Set(STADIUMS.map((s) => s.continent))].sort();

function SelectedCard({ s, me, onClose }: { s: Stadium; me: LatLng | null; onClose: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="glass overflow-hidden rounded-2xl">
      <div className="relative">
        <WikiImage title={s.wiki} width={640} alt={s.name} className="aspect-[16/9]" />
        <button onClick={onClose} className="absolute top-2 left-2 grid size-8 place-items-center rounded-full bg-black/60 text-sm" aria-label="Close">
          ✕
        </button>
      </div>
      <div className="space-y-3 p-4">
        <div>
          <h3 className="font-display text-2xl uppercase leading-tight">{s.name}</h3>
          <p className="text-sm text-slate-400">
            {COUNTRY_INFO[s.cc]?.flag} {s.city}, {s.country}
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-xl bg-white/5 p-2">
            <dt className="text-xs text-slate-500">Capacity</dt>
            <dd>{s.capacity ? s.capacity.toLocaleString() : '—'}</dd>
          </div>
          <div className="rounded-xl bg-white/5 p-2">
            <dt className="text-xs text-slate-500">Opened</dt>
            <dd>{s.opened ?? '—'}</dd>
          </div>
          <div className="col-span-2 rounded-xl bg-white/5 p-2">
            <dt className="text-xs text-slate-500">Sports</dt>
            <dd>{s.sports.map((id) => `${sportById(id)?.icon} ${sportById(id)?.name}`).join(' · ')}</dd>
          </div>
          <div className="col-span-2 rounded-xl bg-white/5 p-2">
            <dt className="text-xs text-slate-500">Address</dt>
            <dd>{s.address}</dd>
            <dd className="mt-1 text-xs text-slate-500">{s.lat.toFixed(4)}, {s.lng.toFixed(4)}{me && ` · ${Math.round(haversineKm(me, s)).toLocaleString()} km from you`}</dd>
          </div>
        </dl>
        <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
          <Link to={`/stadiums/${s.id}`} className="glow-btn rounded-full px-4 py-2 text-center">Stadium profile</Link>
          <a href={engineUrl(s)} className="rounded-full border border-white/15 px-4 py-2 text-center hover:bg-white/10">Explore in 3D</a>
          <Link to={`/stadiums/${s.id}#getting-there`} className="col-span-2 rounded-full border border-white/15 px-4 py-2 text-center hover:bg-white/10">
            Route from my town
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

export default function ExplorePage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [continent, setContinent] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [sport, setSport] = useState<SportId | ''>((params.get('sport') as SportId) ?? '');
  const [minCap, setMinCap] = useState(0);
  const [withFixtures, setWithFixtures] = useState(false);
  const [selected, setSelected] = useState<Stadium | null>(() => STADIUMS.find((s) => s.id === params.get('id')) ?? null);
  const [me, setMe] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState('');
  const [world, setWorld] = useState<Place[]>([]);
  const [fly, setFly] = useState<LatLng | null>(selected);

  const countries = useMemo(() => [...new Set(STADIUMS.filter((s) => !continent || s.continent === continent).map((s) => s.country))].sort(), [continent]);
  const cities = useMemo(() => [...new Set(STADIUMS.filter((s) => (!country || s.country === country) && (!continent || s.continent === continent)).map((s) => s.city))].sort(), [country, continent]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = STADIUMS.filter(
      (s) =>
        (!needle || `${s.name} ${s.city} ${s.country} ${s.wiki}`.toLowerCase().includes(needle)) &&
        (!continent || s.continent === continent) &&
        (!country || s.country === country) &&
        (!city || s.city === city) &&
        (!sport || s.sports.includes(sport)) &&
        (!minCap || (s.capacity ?? 0) >= minCap) &&
        (!withFixtures || !!s.teams?.length),
    );
    return me ? out.sort((a, b) => haversineKm(me, a) - haversineKm(me, b)) : out;
  }, [q, continent, country, city, sport, minCap, withFixtures, me]);

  const select = (s: Stadium) => {
    setSelected(s);
    setFly({ lat: s.lat, lng: s.lng });
    setParams((p) => {
      p.set('id', s.id);
      return p;
    }, { replace: true });
  };

  const locate = async () => {
    setLocating(true);
    setNotice('');
    try {
      const pos = await myLocation();
      setMe(pos);
      setFly(pos);
      setNotice('Sorted by distance from you. Your location stays in this browser.');
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Could not get your location');
    } finally {
      setLocating(false);
    }
  };

  const searchWorld = async () => {
    if (!q.trim()) return;
    setNotice('Searching OpenStreetMap…');
    try {
      const r = await geocode(`${q} stadium`);
      const r2 = r.length ? r : await geocode(q);
      setWorld(r2);
      setNotice(r2.length ? `${r2.length} places found on OpenStreetMap (not yet in our catalogue: no 3D view or tickets).` : 'Nothing found.');
      if (r2[0]) setFly(r2[0]);
    } catch {
      setNotice('Search is unavailable right now.');
    }
  };

  const reset = () => {
    setQ('');
    setContinent('');
    setCountry('');
    setCity('');
    setSport('');
    setMinCap(0);
    setWithFixtures(false);
    setWorld([]);
  };

  return (
    <div className="grid pt-16 lg:h-dvh lg:grid-cols-[400px_1fr]">
      <aside className="order-2 flex min-h-0 flex-col border-white/10 bg-night lg:order-1 lg:border-r">
        <div className="space-y-3 border-b border-white/10 p-4">
          <h1 className="font-display text-2xl uppercase tracking-wide">Global stadium map</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!list.length) void searchWorld();
            }}
            className="flex gap-2"
          >
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search stadium, city or country"
              className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm outline-none focus:border-electric"
              aria-label="Search stadiums"
            />
            <button type="button" onClick={locate} disabled={locating} className="rounded-full border border-white/10 bg-white/5 px-3 text-sm hover:bg-white/10" title="Find stadiums near me">
              {locating ? '…' : '📍 Near me'}
            </button>
          </form>
          <div className="grid grid-cols-3 gap-2 text-sm">
            <select value={continent} onChange={(e) => { setContinent(e.target.value); setCountry(''); setCity(''); }} className="rounded-xl border border-white/10 bg-white/5 px-2 py-1.5" aria-label="Continent">
              <option value="" className="bg-slate-900">All continents</option>
              {CONTINENTS.map((c) => <option key={c} className="bg-slate-900">{c}</option>)}
            </select>
            <select value={country} onChange={(e) => { setCountry(e.target.value); setCity(''); }} className="rounded-xl border border-white/10 bg-white/5 px-2 py-1.5" aria-label="Country">
              <option value="" className="bg-slate-900">All countries</option>
              {countries.map((c) => <option key={c} className="bg-slate-900">{c}</option>)}
            </select>
            <select value={city} onChange={(e) => setCity(e.target.value)} className="rounded-xl border border-white/10 bg-white/5 px-2 py-1.5" aria-label="City">
              <option value="" className="bg-slate-900">All cities</option>
              {cities.map((c) => <option key={c} className="bg-slate-900">{c}</option>)}
            </select>
          </div>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            <Chip active={!sport} onClick={() => setSport('')}>All</Chip>
            {SPORTS.map((s) => (
              <Chip key={s.id} active={sport === s.id} color={s.color} onClick={() => setSport(sport === s.id ? '' : s.id)}>
                {s.icon} {s.name}
              </Chip>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 text-sm">
            <select value={minCap} onChange={(e) => setMinCap(Number(e.target.value))} className="rounded-xl border border-white/10 bg-white/5 px-2 py-1.5" aria-label="Capacity">
              {CAPACITY.map((c) => <option key={c.v} value={c.v} className="bg-slate-900">{c.label}</option>)}
            </select>
            <label className="flex items-center gap-2 text-slate-300">
              <input type="checkbox" checked={withFixtures} onChange={(e) => setWithFixtures(e.target.checked)} className="accent-electric" /> Fixtures available
            </label>
            <button onClick={reset} className="text-xs text-slate-400 hover:text-white">Reset</button>
          </div>
          {notice && <p className="text-xs text-volt">{notice}</p>}
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          <AnimatePresence mode="wait">
            {selected && <SelectedCard key={selected.id} s={selected} me={me} onClose={() => setSelected(null)} />}
          </AnimatePresence>
          <p className="text-xs uppercase tracking-widest text-slate-500">{list.length} stadiums</p>
          {list.length === 0 && (
            <div className="glass rounded-2xl p-4 text-sm text-slate-300">
              No stadium in our catalogue matches.
              {q.trim() && (
                <button onClick={searchWorld} className="mt-2 block text-volt hover:underline">
                  Search “{q}” on OpenStreetMap worldwide →
                </button>
              )}
            </div>
          )}
          {world.map((p) => (
            <a key={`${p.lat},${p.lng}`} href={`https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`} target="_blank" rel="noreferrer" className="block rounded-xl border border-white/10 p-3 text-sm hover:bg-white/5">
              📍 {p.label}
              <span className="mt-1 block text-xs text-volt">Open in Google Maps →</span>
            </a>
          ))}
          {list.map((s) => (
            <button
              key={s.id}
              onClick={() => select(s)}
              className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left transition ${selected?.id === s.id ? 'border-gold/60 bg-gold/10' : 'border-white/5 bg-white/[0.02] hover:bg-white/5'}`}
            >
              <WikiImage title={s.wiki} width={160} alt="" credit={false} className="size-14 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{s.name}</p>
                <p className="truncate text-xs text-slate-400">
                  {COUNTRY_INFO[s.cc]?.flag} {s.city}, {s.country}
                </p>
                <p className="text-xs text-slate-500">
                  {s.sports.map((id) => sportById(id)?.icon).join(' ')} {s.capacity ? `· ${s.capacity.toLocaleString()}` : ''}
                  {me && ` · ${Math.round(haversineKm(me, s)).toLocaleString()} km`}
                </p>
              </div>
            </button>
          ))}
        </div>
      </aside>
      <div className="order-1 h-[55vh] lg:order-2 lg:h-auto">
        <StadiumMap stadiums={list} activeId={selected?.id} onSelect={select} me={me} extra={world} flyTo={fly} flyZoom={fly && selected && fly.lat === selected.lat ? 14 : 5} className="h-full w-full" />
      </div>
    </div>
  );
}
