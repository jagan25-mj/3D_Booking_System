import './ui/styles.css';
import { findFacilities, nearbyFacilities } from './data/facilities';
import { FacilityLayer } from './scene/facilities';
import { mountFoodOrder } from './ui/foodOrder';
import { wordsFor } from './data/sport';
import { useSportLabels } from './ui/labels';
import { mountVenuePicker } from './ui/venuePicker';
import * as THREE from 'three';
import { CameraController } from './camera/cameraController';
import { loadStadium, type Stadium } from './data/loadData';
import { parseSeatId } from './data/seatId';
import { loadTickets, type Tickets } from './data/tickets';
import { attachKeyboard } from './interaction/keyboard';
import { Picker } from './interaction/picking';
import { PointerInput } from './interaction/pointer';
import { Crowd } from './scene/crowd';
import { SectionLabels } from './scene/labels';
import { Lighting } from './scene/lighting';
import { buildPitch } from './scene/pitch';
import { AdaptiveResolution, applyQuality, defaultQuality } from './scene/quality';
import { buildRoof } from './scene/roof';
import { buildSurroundings } from './scene/surroundings';
import { createScene } from './scene/sceneSetup';
import { SeatLayer } from './scene/seats';
import { buildAisles, findAisles } from './scene/aisles';
import { buildDetails } from './scene/details';
import { buildOpenings } from './scene/openings';
import { buildHandrails } from './scene/rails';
import { buildShell, buildSteps } from './scene/stands';
import { buildClearance } from './scene/clearance';
import { TicketColors } from './scene/ticketColors';
import { createActions, type Actions } from './state/actions';
import { createStore, initialState, sameSeat, type AppState, type AppStore } from './state/store';
import { FpsMeter, mountHudControls } from './ui/hud';
import { mountOverlay } from './ui/overlay';
import { mountPanel } from './ui/panel';
import { mountIntro } from './ui/intro';
import { mountCheckout } from './ui/checkout';
import { findVipBoxes, sellBox, VipBoxes } from './data/vipBoxes';
import { buildVipBoxes } from './scene/vipBoxes';
import { Tooltip } from './ui/tooltip';
import { connectExplorer, explorerVenue, isEmbedded, withExplorerFacilities } from './explorer/bridge3d';

const VIP_GOLD = new THREE.Color('#d4af37');
const VIP_TAKEN = new THREE.Color('#5e5232');

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Update the loading text and let the browser paint it before the next blocking step. */
async function step(text: string): Promise<void> {
  el('loading-text').textContent = text;
  // rAF never fires in a background tab, so don't let it stall the boot there.
  await new Promise((r) => {
    requestAnimationFrame(() => setTimeout(r, 0));
    setTimeout(r, 60);
  });
}

/** Repaint only the sections whose highlight state changed. */
function connectSeatPaint(store: AppStore, seats: SeatLayer): void {
  const touched = (s: AppState) =>
    [s.hoveredSection, s.hoveredSeat?.section, s.selectedSeat?.section, s.chosenSeat?.section].filter(
      (v): v is number => v != null,
    );
  store.subscribe((s, p) => {
    if (s.focusedSection !== p.focusedSection || s.mode !== p.mode || s.filters !== p.filters) return seats.invalidate();
    const changed =
      s.hoveredSection !== p.hoveredSection ||
      s.hoveredSeat !== p.hoveredSeat ||
      s.selectedSeat !== p.selectedSeat ||
      s.chosenSeat !== p.chosenSeat;
    if (changed) seats.paint(s, new Set([...touched(s), ...touched(p)]));
  });
  seats.invalidate();
}

/** Ticket colours, label fading and arrow-key skipping all follow the current filters. */
function connectTickets(
  store: AppStore,
  stadium: Stadium,
  tickets: Tickets,
  seats: SeatLayer,
  labels: SectionLabels,
  actions: Actions,
  vip: VipBoxes,
): void {
  const colors = new TicketColors(stadium, tickets);
  const apply = (s: AppState) => {
    colors.update(s.filters);
    colors.matches.forEach((m, si) => labels.setDimmed(si, !m || tickets.availableIn(si, s.filters) === 0));
  };
  apply(store.get());
  // Box seats are gold whatever the filters, and are sold with their box, not one by one.
  seats.setBaseColor((ref, out) => {
    const box = vip.boxOf(ref);
    if (box) out.copy(box.sold ? VIP_TAKEN : VIP_GOLD);
    else colors.colorFn(ref, out);
  });
  actions.setSeatFilter((ref) => !vip.boxOf(ref) && tickets.selectable(ref, store.get().filters));
  store.subscribe((s, p) => {
    if (s.filters !== p.filters) apply(s);
  });
}

/** Keeps the selected seat ID in the URL hash so a view can be reloaded or shared. */
function connectHash(store: AppStore, stadium: Stadium): string | null {
  store.subscribe((s, p) => {
    if (s.selectedSeat === p.selectedSeat) return;
    const url = s.selectedSeat ? `#${stadium.id(s.selectedSeat)}` : location.pathname + location.search;
    history.replaceState(null, '', url);
  });
  return decodeURIComponent(location.hash.slice(1)) || null;
}

/** The City Explorer's "Reduce 3D effects" switch, shared through localStorage. */
function reduce3dPref(): boolean {
  try {
    return !!(JSON.parse(localStorage.getItem('blr-explorer-prefs') ?? '{}') as { reduce3d?: boolean }).reduce3d;
  } catch {
    return false;
  }
}

async function boot(): Promise<void> {
  void mountVenuePicker(el('venue-picker'));
  await step('Loading seat map…');
  const stadium = await loadStadium();
  useSportLabels(wordsFor(stadium.data));
  const tickets = await loadTickets(stadium);
  // Before the crowd is placed: a box's seats are all sold or all free.
  const vip = new VipBoxes(findVipBoxes(stadium, tickets));

  await step('Building the stands…');
  const ctx = createScene(el('viewport'));
  const lighting = new Lighting(ctx.scene, ctx.renderer, stadium.data.shell);
  const pitch = buildPitch(stadium.data, ctx.renderer.capabilities.getMaxAnisotropy());
  const steps = buildSteps(stadium.data);
  ctx.scene.add(pitch, steps);
  const aisles = buildAisles(stadium.data);
  if (aisles) ctx.scene.add(aisles);
  const handrails = buildHandrails(stadium.data, findAisles(stadium.data));
  if (handrails) ctx.scene.add(handrails);
  const shell = stadium.data.shell ? buildShell(stadium.data.shell) : null;
  const roof = stadium.data.shell ? buildRoof(stadium.data.shell) : null;
  if (shell) ctx.scene.add(shell);
  const details = stadium.data.shell ? buildDetails(stadium.data.shell) : null;
  if (details) ctx.scene.add(details);
  const openings = stadium.data.shell ? buildOpenings(stadium.data.shell) : null;
  if (openings) ctx.scene.add(openings);
  if (roof) ctx.scene.add(roof.group);
  const surroundings = stadium.data.shell ? buildSurroundings(stadium.data.shell) : null;
  if (surroundings) ctx.scene.add(surroundings);
  const vipBoxes = buildVipBoxes(stadium, vip.boxes);
  ctx.scene.add(vipBoxes);
  // Bengaluru venues from the City Explorer add their demo-layout facilities (food, first aid...).
  const cityVenue = explorerVenue();
  const facilityList = cityVenue ? withExplorerFacilities(cityVenue, stadium, tickets, findFacilities(stadium.data)) : findFacilities(stadium.data);
  const facilities = new FacilityLayer(facilityList);
  ctx.scene.add(facilities.group);
  // Everything built that the free camera must stay out of (seats and crowd sit within the margin).
  const built: Array<THREE.Object3D | null | undefined> = [steps, aisles, handrails, shell, details, openings, roof?.group, vipBoxes, pitch.getObjectByName('venue-structures')];
  const inner = buildClearance(built.filter((o): o is THREE.Object3D => !!o));
  // The buildings round it cover far more ground, so they get a coarser grid of their own.
  const outer = surroundings ? buildClearance([surroundings], { cell: 2 }) : null;
  const clearance = outer ? (x: number, z: number) => Math.max(inner(x, z), outer(x, z)) : inner;

  const boards: THREE.MeshStandardMaterial[] = [];
  pitch.getObjectByName('ad-boards')?.traverse((o) => {
    if (o instanceof THREE.Mesh) boards.push(o.material as THREE.MeshStandardMaterial);
  });
  const materialsOf = (names: string[]) =>
    names
      .map((name) => ctx.scene.getObjectByName(name))
      .filter((o): o is THREE.Mesh => o instanceof THREE.Mesh)
      .map((o) => o.material as THREE.MeshStandardMaterial);
  const exterior = materialsOf(['roof-slab', 'facade', 'facade-cladding', 'apron', 'surroundings']);
  lighting.attach(roof?.fixtures ?? null, boards, exterior, materialsOf(['facade-glass']));

  await step(`Placing ${stadium.totalSeats.toLocaleString('en')} seats and the crowd…`);
  const seats = new SeatLayer(stadium);
  const crowd = new Crowd(stadium, tickets);
  const labels = new SectionLabels(stadium, tickets);
  ctx.scene.add(seats.group, crowd.group, seats.marker, labels.group);

  const store = createStore<AppState>({
    ...initialState,
    quality: defaultQuality(),
    filters: { ...initialState.filters, minPrice: tickets.minPrice, maxPrice: tickets.maxPrice },
  });
  const cameraController = new CameraController(ctx.camera, ctx.renderer.domElement, stadium, clearance);
  const actions = createActions(store, cameraController, stadium);
  const occluders = ([shell, openings, roof?.group, surroundings] as Array<THREE.Object3D | null | undefined>).filter((o): o is THREE.Object3D => !!o);
  const picker = new Picker(stadium, seats, ctx.camera, occluders);
  const tooltip = new Tooltip(el('tooltip'), ctx.container.parentElement!);
  const pointer = new PointerInput(ctx.renderer.domElement, stadium, store, tickets, picker, cameraController, actions, tooltip);

  connectSeatPaint(store, seats);
  connectTickets(store, stadium, tickets, seats, labels, actions, vip);
  pointer.vipBoxOf = (ref) => vip.boxOf(ref);

  lighting.setTime(store.get().timeOfDay);
  const resolution = new AdaptiveResolution(ctx.renderer);
  applyQuality(store.get().quality, resolution, lighting, crowd, seats);
  store.subscribe((s, p) => {
    if (s.timeOfDay !== p.timeOfDay) lighting.setTime(s.timeOfDay);
    if (s.quality !== p.quality) applyQuality(s.quality, resolution, lighting, crowd, seats);
    if (s.fov !== p.fov) cameraController.setSeatFov(s.fov);
    if (s.aim !== p.aim) cameraController.setAim(s.aim);
  });
  cameraController.setSeatFov(store.get().fov);
  cameraController.setAim(store.get().aim);
  cameraController.onFovWheel = (fov) => actions.setFov(fov);

  mountPanel(el('panel'), stadium, tickets, store, actions, vip, facilityList);
  mountFoodOrder(stadium, tickets, store);
  // In a seat view only the gate, exit, washrooms and car park nearest the seat stay marked.
  store.subscribe((s, p) => {
    if (s.showFacilities !== p.showFacilities) facilities.setShown(s.showFacilities);
    if (s.mode === p.mode && s.selectedSeat === p.selectedSeat) return;
    if (s.mode !== 'seat' || !s.selectedSeat) return facilities.setFocus(null);
    const n = nearbyFacilities(facilityList, stadium.eye(s.selectedSeat));
    facilities.setFocus([n.gate, n.exit, n.washroom, n.parking].flatMap((x) => (x ? [x.facility] : [])));
  });
  mountOverlay(el('stage-overlay'), stadium, store, actions);
  mountCheckout({
    stadium,
    tickets,
    vip,
    store,
    actions,
    onPurchased(order) {
      if (order.item.kind === 'box') sellBox(stadium, tickets, order.item.box);
      else tickets.setSold(order.item.seat.section, [stadium.instanceIndex(order.item.seat)], true);
      seats.invalidate();
      store.set({ orders: [...store.get().orders, order], chosenSeat: null, chosenBox: null });
    },
  });
  attachKeyboard(store, actions);
  if (cityVenue) connectExplorer({ venue: cityVenue, model: stadium, store, actions, camera: cameraController, setKinds: (k) => facilities.setKinds(k) });

  const fps = new FpsMeter();
  const seatCount = document.createElement('span');
  seatCount.className = 'muted seat-count';
  seatCount.textContent = `${stadium.totalSeats.toLocaleString('en')} seats`;
  mountHudControls(el('hud'), store);
  el('hud').append(seatCount, fps.el);

  const openFromHash = (id: string | null) => {
    const parsed = id ? parseSeatId(id) : null;
    const ref = parsed ? stadium.refFromNumbers(parsed.section, parsed.row, parsed.seat) : null;
    if (ref && !sameSeat(ref, store.get().selectedSeat)) actions.viewSeat(ref);
  };
  const linkedSeat = connectHash(store, stadium);
  // Fly in from afar, unless a seat link opens a view straight away, motion is turned down, or a
  // test is driving the browser (smoke tests start from the overview).
  const params = new URLSearchParams(location.search);
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.webdriver || params.get('intro') === '0' || isEmbedded() || reduce3dPref();
  if (!linkedSeat && !quiet) {
    cameraController.playIntro();
    const title = mountIntro(el('stage-overlay'), stadium.data.name, () => cameraController.skipIntro());
    const watch = () => (cameraController.introPlaying ? requestAnimationFrame(watch) : title.hide());
    requestAnimationFrame(watch);
  }
  openFromHash(linkedSeat);
  // replaceState never fires this, so it only reacts to links pasted or followed in the same tab.
  window.addEventListener('hashchange', () => openFromHash(decodeURIComponent(location.hash.slice(1)) || null));

  const timer = new THREE.Timer();
  let last = performance.now();
  if (reduce3dPref()) store.set({ quality: 'low' });
  const frame = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    timer.update(now);
    last = now;
    cameraController.update(dt);
    pointer.update();
    seats.updateLod(ctx.camera);
    crowd.updateLod(ctx.camera);
    lighting.update(ctx.camera);
    const s = store.get();
    seats.flush(s);
    crowd.hideSeat(s.mode === 'seat' ? s.selectedSeat : null);
    seats.updateMarker(s.selectedSeat, s.mode !== 'seat', ctx.camera, timer.getElapsed());
    labels.group.visible = s.showLabels && s.mode !== 'seat';
    if (labels.group.visible) labels.update(ctx.camera);
    ctx.renderer.render(ctx.scene, ctx.camera);
    fps.sample(now);
    resolution.update(fps.value, now);
    fps.note = resolution.cappedAt60
      ? `60 fps target (display ${resolution.refresh.hz} Hz)`
      : resolution.scale < 0.99
        ? `${Math.round(resolution.scale * 100)}% res`
        : '';
  };
  ctx.renderer.setAnimationLoop(frame);
  // Stop drawing while the tab is hidden; pick up without a time jump when it comes back.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ctx.renderer.setAnimationLoop(null);
    else {
      last = performance.now();
      ctx.renderer.setAnimationLoop(frame);
    }
  });
  // Once the first frames are up, get the other time of day's materials compiling.
  const whenIdle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1000));
  whenIdle(() => lighting.prewarm(ctx.scene, ctx.camera));

  if (import.meta.env.DEV) {
    /** Jump straight into a seat view without animating, for repeatable screenshots. */
    const goToSeat = (id: string) => {
      const p = parseSeatId(id);
      const r = p && stadium.refFromNumbers(p.section, p.row, p.seat);
      if (!r) return false;
      store.set({ mode: 'seat', focusedSection: r.section, selectedSeat: r });
      cameraController.snapToSeat(r);
      return true;
    };
    /**
     * Real on-screen frame rate over `seconds` at the current view and quality. Keep the tab
     * visible and in front: hidden tabs are throttled by the browser.
     */
    const benchmark = (seconds = 5) =>
      new Promise<{ avgFps: number; worstFrameMs: number; frames: number; quality: string }>((resolve) => {
        const times: number[] = [];
        const start = performance.now();
        const tick = (now: number) => {
          times.push(now);
          if (now - start < seconds * 1000) requestAnimationFrame(tick);
          else {
            const gaps = times.slice(1).map((t, i) => t - times[i]);
            resolve({
              avgFps: Math.round((gaps.length * 1000) / (times[times.length - 1] - times[0])),
              worstFrameMs: Math.round(Math.max(...gaps)),
              frames: gaps.length,
              quality: store.get().quality,
            });
          }
        };
        requestAnimationFrame(tick);
      });
    Object.assign(window, {
      __stadium: { stadium, tickets, vip, ctx, cameraController, fps, store, actions, seats, crowd, lighting, picker, resolution, goToSeat, benchmark },
    });
  }
}

boot()
  .then(() => el('loading').classList.add('is-done'))
  .catch((err: unknown) => {
    console.error(err);
    el('loading').classList.add('is-error');
    el('loading-text').textContent = `Could not start: ${err instanceof Error ? err.message : String(err)}`;
  });
