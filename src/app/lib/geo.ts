import { fetchJson } from './fetchJson';

/**
 * Maps and routing on open data, worldwide and without API keys:
 *  - Geocoding: Nominatim (OpenStreetMap)
 *  - Routes: OSRM servers run by FOSSGIS (car, bike, foot profiles)
 *  - Nearby places: Overpass API (OpenStreetMap)
 * Public transport timetables aren't available openly worldwide, so transit opens Google Maps.
 */
export type LatLng = { lat: number; lng: number };

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export interface Place extends LatLng {
  label: string;
}

export async function geocode(q: string): Promise<Place[]> {
  const r = await fetchJson<Array<{ lat: string; lon: string; display_name: string }>>(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(q)}`,
    { ttlMs: 24 * 3600_000, init: { headers: { 'Accept-Language': navigator.language || 'en' } } },
  );
  return r.map((p) => ({ lat: Number(p.lat), lng: Number(p.lon), label: p.display_name }));
}

export async function reverseGeocode(p: LatLng): Promise<string> {
  const r = await fetchJson<{ display_name?: string }>(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&lat=${p.lat}&lon=${p.lng}`,
    { ttlMs: 24 * 3600_000 },
  );
  return r.display_name ?? `${p.lat.toFixed(3)}, ${p.lng.toFixed(3)}`;
}

export type TravelMode = 'driving' | 'cycling' | 'walking';

const OSRM: Record<TravelMode, string> = {
  driving: 'https://routing.openstreetmap.de/routed-car/route/v1/driving',
  cycling: 'https://routing.openstreetmap.de/routed-bike/route/v1/driving',
  walking: 'https://routing.openstreetmap.de/routed-foot/route/v1/driving',
};

export interface Route {
  mode: TravelMode;
  distanceKm: number;
  durationMin: number;
  /** [lat, lng] pairs. */
  line: Array<[number, number]>;
}

export async function route(from: LatLng, to: LatLng, mode: TravelMode): Promise<Route> {
  const url = `${OSRM[mode]}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=simplified&geometries=geojson`;
  const r = await fetchJson<{ code: string; routes?: Array<{ distance: number; duration: number; geometry: { coordinates: Array<[number, number]> } }> }>(url, {
    ttlMs: 3600_000,
    timeoutMs: 20_000,
  });
  const best = r.routes?.[0];
  if (r.code !== 'Ok' || !best) throw new Error('No route found between these places');
  return {
    mode,
    distanceKm: best.distance / 1000,
    durationMin: best.duration / 60,
    line: best.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
  };
}

export function googleDirections(to: LatLng & { name?: string }, from?: LatLng | null, mode: TravelMode | 'transit' = 'driving'): string {
  const p = new URLSearchParams({ api: '1', destination: `${to.lat},${to.lng}`, travelmode: mode === 'cycling' ? 'bicycling' : mode });
  if (from) p.set('origin', `${from.lat},${from.lng}`);
  return `https://www.google.com/maps/dir/?${p}`;
}

export type PoiKind = 'airport' | 'rail' | 'metro' | 'bus' | 'hotel' | 'restaurant' | 'parking' | 'hospital' | 'police' | 'taxi';

export interface Poi extends LatLng {
  id: string;
  kind: PoiKind;
  name: string;
  distanceKm: number;
}

export const POI_LABEL: Record<PoiKind, { label: string; icon: string }> = {
  airport: { label: 'Airports', icon: '✈️' },
  rail: { label: 'Railway stations', icon: '🚆' },
  metro: { label: 'Metro / subway', icon: '🚇' },
  bus: { label: 'Bus stations', icon: '🚌' },
  taxi: { label: 'Taxi ranks', icon: '🚕' },
  parking: { label: 'Parking', icon: '🅿️' },
  hotel: { label: 'Hotels', icon: '🏨' },
  restaurant: { label: 'Restaurants & food courts', icon: '🍽️' },
  hospital: { label: 'Hospitals', icon: '🏥' },
  police: { label: 'Police', icon: '🚓' },
};

function kindOf(t: Record<string, string>): PoiKind | null {
  if (t.aeroway === 'aerodrome') return 'airport';
  if (t.station === 'subway' || t.subway === 'yes' || t.railway === 'subway_entrance') return 'metro';
  if (t.railway === 'station' || t.railway === 'halt') return 'rail';
  if (t.amenity === 'bus_station') return 'bus';
  if (t.amenity === 'taxi') return 'taxi';
  if (t.amenity === 'parking') return 'parking';
  if (t.tourism === 'hotel') return 'hotel';
  if (t.amenity === 'restaurant' || t.amenity === 'fast_food' || t.amenity === 'food_court') return 'restaurant';
  if (t.amenity === 'hospital') return 'hospital';
  if (t.amenity === 'police') return 'police';
  return null;
}

const OVERPASS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

/** Transport, hotels, food and emergency services around a venue (2.5 km; airports 60 km). */
export async function nearby(p: LatLng): Promise<Poi[]> {
  const a = `${p.lat},${p.lng}`;
  const q = `[out:json][timeout:25];(
    nwr["aeroway"="aerodrome"]["iata"](around:60000,${a});
    nwr["railway"~"^(station|halt)$"](around:2500,${a});
    nwr["station"="subway"](around:2500,${a});
    nwr["amenity"~"^(bus_station|taxi|parking|hospital|police)$"](around:2500,${a});
    nwr["tourism"="hotel"](around:2000,${a});
    nwr["amenity"~"^(restaurant|fast_food|food_court)$"]["name"](around:1000,${a});
  );out center tags 400;`;
  type Resp = { elements: Array<{ id: number; type: string; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }> };
  let r: Resp | null = null;
  let lastError: unknown;
  // The public Overpass servers are often overloaded: try each in turn.
  for (const server of OVERPASS) {
    try {
      r = await fetchJson<Resp>(server, {
        ttlMs: 24 * 3600_000,
        timeoutMs: 25_000,
        init: { method: 'POST', body: `data=${encodeURIComponent(q)}`, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
      });
      if (Array.isArray(r.elements)) break;
    } catch (e) {
      lastError = e;
    }
  }
  if (!r?.elements) throw lastError instanceof Error ? lastError : new Error('Place search unavailable');
  const out: Poi[] = [];
  for (const e of r.elements) {
    const t = e.tags ?? {};
    const kind = kindOf(t);
    const lat = e.lat ?? e.center?.lat;
    const lng = e.lon ?? e.center?.lon;
    if (!kind || lat == null || lng == null) continue;
    const name = t['name:en'] || t.name || (kind === 'parking' ? 'Car park' : kind === 'taxi' ? 'Taxi rank' : '');
    if (!name) continue;
    out.push({ id: `${e.type}/${e.id}`, kind, name, lat, lng, distanceKm: haversineKm(p, { lat, lng }) });
  }
  return out.sort((x, y) => x.distanceKm - y.distanceKm);
}

/** Browser location, only after the user asks (the browser shows its own permission prompt). */
export function myLocation(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('Location is not available in this browser'));
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(new Error(err.code === err.PERMISSION_DENIED ? 'Location permission was declined' : 'Could not get your location')),
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 600_000 },
    );
  });
}

export function formatDuration(min: number): string {
  if (min < 60) return `${Math.round(min)} min`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h >= 24 ? `${Math.floor(h / 24)} d ${h % 24} h` : `${h} h ${m} min`;
}

export function formatKm(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : km < 100 ? `${km.toFixed(1)} km` : `${Math.round(km).toLocaleString()} km`;
}
