import type { LoadedVenue } from '../context';
import { mapsUrl } from '../data/bengaluru';
import type { Facility, FacilityCategory, FoodStall, Gate, Stadium } from '../model';
import { esc, html, ICON, raw, type Raw } from './dom';

export interface Route {
  name: string;
  id: string | null;
  params: URLSearchParams;
}

export function parseRoute(hash = location.hash): Route {
  const h = hash.replace(/^#\/?/, '');
  const [path, query = ''] = h.split('?');
  const [name = '', id = null] = path.split('/').filter(Boolean);
  return { name: name || 'city', id: id ? decodeURIComponent(id) : null, params: new URLSearchParams(query) };
}

export function nav(path: string): void {
  location.hash = path.startsWith('#') ? path : `#${path}`;
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

const dateFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
export const fmtDate = (iso: string) => dateFmt.format(new Date(iso));

export const mapLink = (s: Stadium, travel = 'transit') => mapsUrl(`${s.name}, ${s.address.value ?? s.city}`, travel);

export const CATEGORY: Record<FacilityCategory, { label: string; icon: keyof typeof ICON; glyph: string }> = {
  gate: { label: 'Gate', icon: 'gate', glyph: 'G' },
  washroom: { label: 'Washrooms', icon: 'wc', glyph: 'WC' },
  'food-court': { label: 'Food court', icon: 'fork', glyph: '' },
  'first-aid': { label: 'First aid', icon: 'aid', glyph: '+' },
  'accessible-entrance': { label: 'Accessible entrance', icon: 'access', glyph: '♿' },
  'vip-chamber': { label: 'VIP chamber', icon: 'vip', glyph: 'V' },
};

export const PRICE_BAND = { 1: '₹ (budget)', 2: '₹₹ (mid)', 3: '₹₹₹ (premium)' } as const;

export interface MapMarker {
  id: string;
  kind: FacilityCategory;
  label: string;
  x: number;
  z: number;
  /** Fill override, e.g. price-band colour for food. */
  tone?: string;
}

/** Facility markers for the 2D map, with stalls grouped by food court so it stays readable. */
export function markersFor(lv: LoadedVenue, kinds: FacilityCategory[]): MapMarker[] {
  const out: MapMarker[] = [];
  if (kinds.includes('gate')) lv.layout.gates.forEach((g: Gate) => g.position && out.push({ id: g.gateId, kind: 'gate', label: `${g.displayName} · status not available (demo) · nearest transport not verified`, x: g.position.x, z: g.position.z }));
  lv.layout.facilities.forEach((f: Facility) => {
    if (!kinds.includes(f.category)) return;
    if (f.category === 'food-court') {
      const stalls = lv.layout.food.filter((s: FoodStall) => s.location === f.name);
      if (!stalls.length) return;
      const band = Math.min(...stalls.map((s) => s.priceBand)) as 1 | 2 | 3;
      out.push({ id: f.id, kind: f.category, label: `${f.name}: ${stalls.length} stall${stalls.length > 1 ? 's' : ''}, from ${PRICE_BAND[band]}`, x: f.position.x, z: f.position.z, tone: `band-${band}` });
    } else out.push({ id: f.id, kind: f.category, label: f.name, x: f.position.x, z: f.position.z });
  });
  return out;
}

/**
 * 2D plan of the demo bowl: one quadrilateral per section from its corner seats, the playing
 * area, and facility markers. Works without WebGL; every marker is a keyboard-reachable button.
 */
export function venueMap(
  lv: LoadedVenue,
  opts: {
    markers: MapMarker[];
    sectionClass?: (index: number) => string;
    sectionLabel?: (index: number) => string;
    interactiveSections?: boolean;
    caption: string;
  },
): Raw {
  const { model } = lv;
  let ext = 0;
  const polys = model.sections.map((s) => {
    const front = s.rows[0].seats;
    const back = s.rows[s.rows.length - 1].seats;
    const pts = [front[0], front[front.length - 1], back[back.length - 1], back[0]].map((t) => [t[1], t[3]]);
    pts.forEach(([x, z]) => (ext = Math.max(ext, Math.abs(x), Math.abs(z))));
    return pts;
  });
  opts.markers.forEach((m) => (ext = Math.max(ext, Math.abs(m.x), Math.abs(m.z))));
  ext += 12;
  const { length, width } = model.data.pitch;
  const sport = model.data.sport ?? 'football';
  const field =
    sport === 'cricket'
      ? `<ellipse cx="0" cy="0" rx="${length / 2 + 12}" ry="${width / 2 + 12}" class="x-map__field"/><rect x="-1.5" y="-10" width="3" height="20" class="x-map__strip"/>`
      : `<rect x="${-length / 2}" y="${-width / 2}" width="${length}" height="${width}" class="x-map__field${sport === 'hockey' ? ' x-map__field--hockey' : ''}"/><line x1="0" y1="${-width / 2}" x2="0" y2="${width / 2}" class="x-map__line"/>`;
  const sections = polys
    .map((p, i) => {
      const d = `M${p.map(([x, z]) => `${x.toFixed(1)},${z.toFixed(1)}`).join('L')}Z`;
      const cls = `x-map__section ${opts.sectionClass?.(i) ?? ''}`;
      const label = opts.sectionLabel?.(i) ?? `Section ${model.sections[i].id}`;
      return opts.interactiveSections
        ? `<path d="${d}" class="${cls}" data-section="${i}" tabindex="0" role="button" aria-label="${esc(label)}"><title>${esc(label)}</title></path>`
        : `<path d="${d}" class="${cls}"><title>${esc(label)}</title></path>`;
    })
    .join('');
  const r = ext / 26;
  const markers = opts.markers
    .map((m) => {
      const c = CATEGORY[m.kind];
      const inner = m.kind === 'food-court' ? `<path d="M${-r * 0.35},${-r * 0.55}v${r * 1.1}M${r * 0.3},${-r * 0.55}v${r * 1.1}" class="x-map__glyphline"/>` : `<text y="${r * 0.38}" text-anchor="middle" class="x-map__glyph" style="font-size:${r * (c.glyph.length > 1 ? 0.8 : 1.1)}px">${c.glyph || ''}</text>`;
      return `<g class="x-map__marker x-map__marker--${m.kind} ${m.tone ?? ''}" transform="translate(${m.x.toFixed(1)},${m.z.toFixed(1)})" data-marker="${esc(m.id)}" tabindex="0" role="button" aria-label="${esc(m.label)}"><title>${esc(m.label)}</title><circle r="${r}"/>${inner}</g>`;
    })
    .join('');
  return html`
    <figure class="x-map">
      <svg viewBox="${-ext} ${-ext} ${ext * 2} ${ext * 2}" role="group" aria-label="${opts.caption}">
        ${raw(field)}${raw(sections)}${raw(markers)}
      </svg>
      <figcaption class="x-muted">${opts.caption}</figcaption>
    </figure>`;
}

/** The 3D view in an iframe: the existing engine in embed mode, loaded only when asked for. */
export function frame3d(lv: LoadedVenue, seatId?: string): string {
  return `${import.meta.env.BASE_URL}?venue=${encodeURIComponent(lv.venue.modelId)}&embed=1&intro=0${seatId ? `#${encodeURIComponent(seatId)}` : ''}`;
}

export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Messages between the explorer and the embedded 3D view. */
export type ToFrame = { type: 'reset' } | { type: 'view-seat'; id: string } | { type: 'skip' } | { type: 'facilities'; on: boolean; kinds?: string[] } | { type: 'reduce'; on: boolean };
export type FromFrame = { type: 'ready' } | { type: 'seat-viewed'; id: string } | { type: 'seat-chosen'; id: string } | { type: 'box-chosen'; index: number } | { type: 'flying'; on: boolean };

export function postToFrame(frame: HTMLIFrameElement | null, msg: ToFrame): void {
  frame?.contentWindow?.postMessage({ ssv: 1, ...msg }, location.origin);
}
