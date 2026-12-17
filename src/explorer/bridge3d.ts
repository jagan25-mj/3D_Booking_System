import type { CameraController } from '../camera/cameraController';
import type { Facility as Built, FacilityKind } from '../data/facilities';
import type { Stadium as Model } from '../data/loadData';
import { parseSeatId } from '../data/seatId';
import type { Tickets } from '../data/tickets';
import { venueParam } from '../data/venue';
import type { Actions } from '../state/actions';
import type { AppStore } from '../state/store';
import { stadiums } from './data/bengaluru';
import type { Stadium } from './model';
import { buildLayout, DEMO_LABEL } from './venueLayout';

/**
 * Glue between the original 3D viewer and the City Explorer, used only for the Bengaluru venues
 * (`?venue=blr-...`). Everything else in the viewer behaves exactly as before.
 */

export function explorerVenue(): Stadium | null {
  const id = venueParam();
  return stadiums.find((s) => s.modelId === id) ?? null;
}

export const isEmbedded = () => new URLSearchParams(location.search).get('embed') === '1' && window.parent !== window;

const BAND_COLOUR = { 1: '#15803d', 2: '#b45309', 3: '#7c3aed' } as const;

/**
 * The demo layout's extra markers (food courts by price band, first aid, accessible entrances,
 * VIP chambers) added to the viewer's own list, and its gates renamed "Demo Gate …".
 */
export function withExplorerFacilities(venue: Stadium, model: Model, tickets: Tickets, list: Built[]): Built[] {
  const layout = buildLayout(venue, model, tickets);
  const renamed = list.map((f) => (f.kind === 'gate' ? { ...f, name: `Demo ${f.name}` } : f.gate ? { ...f, gate: `Demo ${f.gate}` } : f));
  const extra: Built[] = layout.facilities.flatMap((f): Built[] => {
    const p = f.position;
    if (f.category === 'food-court') {
      const stalls = layout.food.filter((s) => s.location === f.name);
      if (!stalls.length) return [];
      const band = Math.min(...stalls.map((s) => s.priceBand)) as 1 | 2 | 3;
      return [{ kind: 'food', name: `Food ${f.name.replace('Food court ', '')}`, x: p.x, y: p.y, z: p.z, tone: BAND_COLOUR[band] }];
    }
    if (f.category === 'first-aid') return [{ kind: 'firstaid', name: f.name, x: p.x, y: p.y, z: p.z }];
    if (f.category === 'accessible-entrance') return [{ kind: 'accessible', name: 'Accessible', x: p.x, y: p.y + 3, z: p.z }];
    return [];
  });
  // One marker for all the VIP chambers (they sit side by side), so the stand isn't buried in labels.
  const vips = layout.facilities.filter((f) => f.category === 'vip-chamber');
  if (vips.length) {
    const mid = vips[Math.floor(vips.length / 2)].position;
    extra.push({ kind: 'vip', name: 'VIP chambers', x: mid.x, y: mid.y + 1, z: mid.z });
  }
  return [...renamed, ...extra];
}

/** Lets the embedding page choose which markers show; returns nothing. */
export type SetKinds = (kinds: FacilityKind[] | null) => void;

interface Deps {
  setKinds: SetKinds;
  venue: Stadium;
  model: Model;
  store: AppStore;
  actions: Actions;
  camera: CameraController;
}

export function connectExplorer({ venue, model, store, actions, camera, setKinds }: Deps): void {
  const embedded = isEmbedded();
  const post = (msg: object) => window.parent.postMessage({ ssv: 1, ...msg }, location.origin);
  const toExplorer = (q: string) => location.assign(`${import.meta.env.BASE_URL}#/seats/${venue.id}?${q}`);

  if (embedded) {
    document.body.classList.add('is-embed');
    // Start uncluttered: gates only, until the page asks for more.
    setKinds(['gate']);
    post({ type: 'ready' });
  } else {
    // Full-page viewer: a way back and a plain demo notice in the top bar.
    const bar = document.querySelector('.topbar');
    const back = document.createElement('div');
    back.className = 'explorer-back';
    back.innerHTML = `<a href="${import.meta.env.BASE_URL}#/stadium/${venue.id}">← ${venue.city} explorer</a><span class="demo-chip" title="Seats, gates and facilities are a demo layout">◇ ${DEMO_LABEL}</span>`;
    bar?.prepend(back);
  }

  // Booking for these venues happens in the explorer (INR pricing, fees, holds, login).
  store.subscribe((s, p) => {
    if (s.chosenSeat && s.chosenSeat !== p.chosenSeat) {
      const id = model.id(s.chosenSeat);
      store.set({ chosenSeat: null, chosenBox: null, holdUntil: null, checkoutOpen: false });
      if (embedded) post({ type: 'seat-chosen', id });
      else toExplorer(`add=${encodeURIComponent(id)}`);
    }
    if (s.chosenBox != null && s.chosenBox !== p.chosenBox) {
      const index = s.chosenBox;
      store.set({ chosenSeat: null, chosenBox: null, holdUntil: null, checkoutOpen: false });
      if (embedded) post({ type: 'box-chosen', index });
      else toExplorer(`box=${index}`);
    }
    if (embedded && s.selectedSeat && s.mode === 'seat' && (s.selectedSeat !== p.selectedSeat || p.mode !== 'seat')) {
      post({ type: 'seat-viewed', id: model.id(s.selectedSeat) });
    }
  });

  if (!embedded) return;
  let wasBusy = false;
  const watch = () => {
    if (camera.busy !== wasBusy) {
      wasBusy = camera.busy;
      post({ type: 'flying', on: wasBusy });
    }
    requestAnimationFrame(watch);
  };
  requestAnimationFrame(watch);

  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== window.parent || !(e.data as { ssv?: number })?.ssv) return;
    const m = e.data as { type: string; id?: string; on?: boolean; kinds?: FacilityKind[] };
    if (m.type === 'reset') actions.overview();
    if (m.type === 'view-seat' && m.id) {
      const p = parseSeatId(m.id);
      const ref = p && model.refFromNumbers(p.section, p.row, p.seat);
      if (ref) actions.viewSeat(ref);
    }
    if (m.type === 'skip') {
      const ref = store.get().selectedSeat;
      if (ref && store.get().mode === 'seat') camera.snapToSeat(ref);
      else camera.skipIntro();
    }
    if (m.type === 'facilities') {
      store.set({ showFacilities: !!m.on });
      setKinds(m.kinds ?? null);
    }
    if (m.type === 'reduce' && m.on) store.set({ quality: 'low' });
  });
}
