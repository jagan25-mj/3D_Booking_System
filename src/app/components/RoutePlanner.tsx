import { useEffect, useMemo, useState } from 'react';
import type { Stadium } from '../data/stadiums';
import { formatDuration, formatKm, geocode, googleDirections, haversineKm, myLocation, nearby, POI_LABEL, reverseGeocode, route, type LatLng, type Poi, type PoiKind, type Route, type TravelMode } from '../lib/geo';
import { useAsync } from '../lib/useAsync';
import { StadiumMap } from './StadiumMap';
import { DataStamp, ErrorState, Spinner } from './ui';

const MODES: Array<{ id: TravelMode; label: string; icon: string }> = [
  { id: 'driving', label: 'Drive', icon: '🚗' },
  { id: 'cycling', label: 'Cycle', icon: '🚲' },
  { id: 'walking', label: 'Walk', icon: '🚶' },
];

type Origin = LatLng & { label: string };

/** Route from the visitor's town (or current location, with permission) to the stadium, plus what's nearby. */
export function RoutePlanner({ s }: { s: Stadium }) {
  const [input, setInput] = useState('');
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [mode, setMode] = useState<TravelMode>('driving');
  const [routes, setRoutes] = useState<Partial<Record<TravelMode, Route | 'error' | 'loading'>>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [shownKinds, setShownKinds] = useState<PoiKind[]>(['airport', 'rail', 'metro', 'bus', 'hotel']);
  const pois = useAsync(() => nearby(s), [s.id]);

  const straightKm = origin ? haversineKm(origin, s) : 0;
  const tooFarForRoad = straightKm > 2500;

  useEffect(() => {
    if (!origin || tooFarForRoad) return;
    let live = true;
    const modes: TravelMode[] = straightKm > 150 ? ['driving'] : straightKm > 40 ? ['driving', 'cycling'] : ['driving', 'cycling', 'walking'];
    setRoutes(Object.fromEntries(modes.map((m) => [m, 'loading'])));
    for (const m of modes)
      route(origin, s, m).then(
        (r) => live && setRoutes((p) => ({ ...p, [m]: r })),
        () => live && setRoutes((p) => ({ ...p, [m]: 'error' })),
      );
    return () => {
      live = false;
    };
  }, [origin, s, straightKm, tooFarForRoad]);

  const useMine = async () => {
    setBusy(true);
    setErr('');
    try {
      const p = await myLocation();
      const label = await reverseGeocode(p).catch(() => 'Your location');
      setOrigin({ ...p, label });
      setInput(label.split(',').slice(0, 2).join(','));
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not get your location');
    } finally {
      setBusy(false);
    }
  };

  const lookUp = async () => {
    if (!input.trim()) return;
    setBusy(true);
    setErr('');
    try {
      const [first] = await geocode(input);
      if (!first) setErr('We could not find that place. Try adding the country.');
      else setOrigin(first);
    } catch {
      setErr('Place search is unavailable right now.');
    } finally {
      setBusy(false);
    }
  };

  const current = routes[mode];
  const activeRoute = current && typeof current === 'object' ? current : null;
  const poiList = pois.status === 'ok' ? pois.data : [];
  const byKind = useMemo(() => {
    const m = new Map<PoiKind, Poi[]>();
    for (const p of poiList) m.set(p.kind, [...(m.get(p.kind) ?? []), p]);
    return m;
  }, [poiList]);
  const mapPois = poiList.filter((p) => shownKinds.includes(p.kind) && p.kind !== 'airport').slice(0, 120);
  const fit: Array<[number, number]> | undefined = activeRoute ? activeRoute.line : origin ? [[origin.lat, origin.lng], [s.lat, s.lng]] : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void lookUp();
          }}
          className="flex flex-wrap gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Your town or address, anywhere in the world"
            className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-sm outline-none focus:border-electric"
            aria-label="Starting point"
          />
          <button type="submit" disabled={busy} className="glow-btn rounded-full px-5 py-2.5 text-sm font-semibold">Plan route</button>
          <button type="button" onClick={useMine} disabled={busy} className="rounded-full border border-white/15 px-4 py-2.5 text-sm hover:bg-white/10">📍 Use my location</button>
        </form>
        {busy && <Spinner label="Finding" />}
        {err && <p className="text-sm text-rose-300">{err}</p>}
        <div className="h-[420px] overflow-hidden rounded-2xl border border-white/10">
          <StadiumMap
            stadiums={[s]}
            activeId={s.id}
            me={origin}
            routeLine={activeRoute?.line}
            pois={mapPois}
            fit={fit}
            center={[s.lat, s.lng]}
            zoom={14}
            className="h-full w-full"
          />
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {(Object.keys(POI_LABEL) as PoiKind[]).filter((k) => k !== 'airport').map((k) => (
            <button
              key={k}
              onClick={() => setShownKinds((v) => (v.includes(k) ? v.filter((x) => x !== k) : [...v, k]))}
              aria-pressed={shownKinds.includes(k)}
              className={`rounded-full border px-3 py-1 ${shownKinds.includes(k) ? 'border-volt/50 bg-volt/10 text-volt' : 'border-white/10 text-slate-400'}`}
            >
              {POI_LABEL[k].icon} {POI_LABEL[k].label} {byKind.get(k)?.length ? `(${byKind.get(k)!.length})` : ''}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {origin && (
          <div className="glass space-y-3 rounded-2xl p-4">
            <p className="text-xs uppercase tracking-widest text-slate-500">From</p>
            <p className="text-sm">{origin.label}</p>
            <p className="text-xs text-slate-400">Straight-line distance: {formatKm(straightKm)}</p>
            {tooFarForRoad ? (
              <div className="rounded-xl bg-white/5 p-3 text-sm">
                <p>✈️ This trip crosses about {formatKm(straightKm)}: you'll most likely fly. Roughly {formatDuration((straightKm / 800) * 60 + 90)} in the air plus connections.</p>
                <p className="mt-2 text-xs text-slate-400">Nearest airports to the stadium are listed below.</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {MODES.map((m) => {
                    const r = routes[m.id];
                    return (
                      <button
                        key={m.id}
                        onClick={() => setMode(m.id)}
                        disabled={!r}
                        className={`rounded-xl border p-2 text-center text-xs transition disabled:opacity-30 ${mode === m.id ? 'border-volt bg-volt/10' : 'border-white/10 hover:bg-white/5'}`}
                      >
                        <span className="block text-lg">{m.icon}</span>
                        {m.label}
                        <span className="block text-slate-400">
                          {r === 'loading' ? '…' : r === 'error' ? 'n/a' : r ? formatDuration(r.durationMin) : '—'}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {activeRoute && (
                  <p className="text-sm">
                    {formatKm(activeRoute.distanceKm)} · about {formatDuration(activeRoute.durationMin)} by {mode === 'driving' ? 'car' : mode === 'cycling' ? 'bike' : 'foot'} (without traffic)
                  </p>
                )}
              </>
            )}
            <div className="grid grid-cols-2 gap-2 text-sm">
              <a className="rounded-full border border-white/15 px-3 py-2 text-center hover:bg-white/10" href={googleDirections(s, origin, 'transit')} target="_blank" rel="noreferrer">🚆 Public transport</a>
              <a className="glow-btn rounded-full px-3 py-2 text-center font-semibold" href={googleDirections(s, origin, tooFarForRoad ? 'driving' : mode)} target="_blank" rel="noreferrer">Open in Google Maps</a>
            </div>
            <DataStamp source="OSRM / OpenStreetMap" href="https://routing.openstreetmap.de" />
          </div>
        )}
        {!origin && (
          <div className="glass rounded-2xl p-4 text-sm text-slate-300">
            Enter where you're starting from, or share your location (your browser will ask first). We'll show driving, cycling and walking routes, and open public transport in Google Maps.
            <a className="mt-3 block text-volt hover:underline" href={googleDirections(s, null)} target="_blank" rel="noreferrer">Directions in Google Maps →</a>
          </div>
        )}

        <div className="glass rounded-2xl p-4">
          <p className="mb-2 text-xs uppercase tracking-widest text-slate-500">Nearby</p>
          {pois.status === 'loading' && <Spinner label="Looking around the stadium" />}
          {pois.status === 'error' && <ErrorState detail="OpenStreetMap's place search is busy. Try again in a minute." onRetry={pois.reload} />}
          {pois.status === 'ok' && (
            <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1 text-sm">
              {(['airport', 'rail', 'metro', 'bus', 'taxi', 'parking', 'hotel', 'restaurant', 'hospital', 'police'] as PoiKind[]).map((k) => {
                const items = byKind.get(k);
                if (!items?.length) return null;
                return (
                  <div key={k}>
                    <p className="font-semibold">{POI_LABEL[k].icon} {POI_LABEL[k].label}</p>
                    <ul className="mt-1 space-y-0.5 text-slate-400">
                      {items.slice(0, 4).map((p) => (
                        <li key={p.id} className="flex justify-between gap-2">
                          <span className="truncate">{p.name}</span>
                          <span className="shrink-0 text-xs">{formatKm(p.distanceKm)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
              {pois.data.length === 0 && <p className="text-slate-400">No places mapped nearby.</p>}
              <DataStamp source="OpenStreetMap (Overpass)" href="https://www.openstreetmap.org" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
