import type { SeatRef } from '../../data/loadData';
import { MAX_SEATS, formatCountdown } from '../booking';
import { eventsFor, getPicks, holds, loadVenue, session, setPicks, stadiumById, type LoadedVenue } from '../context';
import type { Seat } from '../model';
import { money, priceBreakdown } from '../pricing';
import { bestValue, boxSeats, DEMO_LABEL, seatInfo } from '../venueLayout';
import { $, $$, announce, badge, html, icon, mount, prefs, raw, type Raw } from './dom';
import { fmtDate, frame3d, markersFor, postToFrame, venueMap, webglAvailable, type FromFrame, type Route } from './shared';

interface Filters {
  maxPrice: number | null;
  section: number | null;
  vip: boolean;
  accessible: boolean;
  shade: boolean;
  best: boolean;
}

const state = {
  venueId: '',
  filters: { maxPrice: null, section: null, vip: false, accessible: false, shade: false, best: false } as Filters,
  preview: null as string | null,
  stage: '' as '' | '2d' | '3d',
  best: [] as string[],
  message: '' as string,
};

function vipOf(lv: LoadedVenue, ref: SeatRef) {
  return lv.layout.boxes.find((b) => b.section === ref.section && b.rows.some((r) => r.row === ref.row && ref.seat >= r.from && ref.seat < r.to)) ?? null;
}

export function seatPrice(lv: LoadedVenue, ref: SeatRef): number {
  return vipOf(lv, ref)?.pricePerGuest ?? lv.tickets.price(ref);
}

export function info(lv: LoadedVenue, ref: SeatRef, eventId: string): Seat {
  const id = lv.model.id(ref);
  const s = seatInfo(lv.model, lv.tickets, ref, {
    vip: !!vipOf(lv, ref),
    held: false,
    soldHere: holds.isSold(lv.venue.id, eventId, id),
  });
  return { ...s, price: seatPrice(lv, ref) };
}

function matches(seat: Seat, f: Filters): boolean {
  if (f.maxPrice != null && seat.price > f.maxPrice) return false;
  if (f.vip && !seat.vip) return false;
  if (f.accessible && !seat.accessible) return false;
  if (f.shade && !seat.shaded) return false;
  if (f.best && !state.best.includes(seat.id)) return false;
  return true;
}

function filtersBar(lv: LoadedVenue): Raw {
  const f = state.filters;
  const { minPrice, maxPrice } = lv.tickets;
  const vipMax = Math.max(maxPrice, ...lv.layout.boxes.map((b) => b.pricePerGuest));
  return html`
    <form class="x-filterbar" aria-label="Seat filters" onsubmit="return false">
      <div class="x-field">
        <label for="f-budget" class="x-label">Budget per seat: <output id="f-budget-out">${f.maxPrice ? `up to ${money(f.maxPrice)}` : 'any'}</output></label>
        <input id="f-budget" type="range" min="${minPrice}" max="${vipMax}" step="50" value="${f.maxPrice ?? vipMax}">
      </div>
      <div class="x-field">
        <label for="f-section" class="x-label">Section</label>
        <select id="f-section" class="x-input"><option value="">All sections</option>
          ${lv.model.sections.map((s, i) => html`<option value="${i}" ${f.section === i ? raw('selected') : ''}>${s.id} · ${lv.model.tierName(s.tier)} · ${lv.tickets.availableCount[i]} free</option>`)}
        </select>
      </div>
      <fieldset class="x-field x-switches"><legend class="x-label">Show only</legend>
        <label class="x-check"><input type="checkbox" data-f="vip" ${f.vip ? raw('checked') : ''}> ${icon('vip')} VIP</label>
        <label class="x-check"><input type="checkbox" data-f="accessible" ${f.accessible ? raw('checked') : ''}> ${icon('access')} Accessible</label>
        <label class="x-check"><input type="checkbox" data-f="shade" ${f.shade ? raw('checked') : ''}> ${icon('shade')} Shade</label>
        <label class="x-check x-check--accent"><input type="checkbox" data-f="best" ${f.best ? raw('checked') : ''}> ${icon('star')} Best value</label>
      </fieldset>
    </form>`;
}

function seatGrid(lv: LoadedVenue, section: number, eventId: string, picks: string[]): Raw {
  const s = lv.model.sections[section];
  const mine = holds.holdFor(lv.venue.id, eventId);
  const rows = s.rows.map((row, ri) => {
    const cells = row.seats.map((_, k) => {
      const ref = { section, row: ri, seat: k };
      const seat = info(lv, ref, eventId);
      const picked = picks.includes(seat.id);
      const held = !!mine?.seatIds.includes(seat.id);
      const status = seat.status === 'sold' ? 'sold' : picked ? 'picked' : held ? 'held' : 'free';
      const dim = status === 'free' && !matches(seat, state.filters);
      const desc = `Row ${seat.row} seat ${seat.number}, ${money(seat.price)}, ${status === 'sold' ? 'unavailable' : status === 'picked' ? 'selected' : status === 'held' ? 'held for you' : 'available'}${seat.vip ? ', VIP' : ''}${seat.accessible ? ', accessible (demo)' : ''}${dim ? ', outside your filters' : ''}`;
      return `<button type="button" class="x-seat is-${status}${dim ? ' is-dim' : ''}${seat.vip ? ' is-vip' : ''}${seat.accessible ? ' is-acc' : ''}${state.best.includes(seat.id) ? ' is-best' : ''}${state.preview === seat.id ? ' is-preview' : ''}" data-seat="${seat.id}" aria-label="${desc}" aria-pressed="${picked}" ${status === 'sold' ? 'aria-disabled="true"' : ''}></button>`;
    });
    return `<div class="x-seatrow" role="group" aria-label="Row ${row.label ?? row.n}"><span class="x-rowlabel" aria-hidden="true">${row.label ?? row.n}</span>${cells.join('')}</div>`;
  });
  return html`
    <section class="x-card x-grid-wrap" aria-labelledby="grid-title">
      <div class="x-sectionhead"><h2 id="grid-title" class="x-h3">Section ${s.id} <span class="x-muted">· ${lv.model.tierName(s.tier)} tier · ${lv.tickets.formatRange(lv.tickets.sectionRange[section])}</span></h2>
        <button type="button" class="x-btn x-btn--sm" id="grid-close">All sections</button></div>
      <p class="x-hint">Front row at the top, nearest the ${lv.model.data.sport === 'cricket' ? 'field' : 'pitch'}. Tab to a seat; Enter previews it, Space adds it.</p>
      <div class="x-seatgrid">${raw(rows.join(''))}</div>
      <ul class="x-seatkey" aria-label="Seat key">
        <li><span class="x-seat is-free" aria-hidden="true"></span> Available</li><li><span class="x-seat is-picked" aria-hidden="true"></span> Your pick</li>
        <li><span class="x-seat is-held" aria-hidden="true"></span> Held for you</li><li><span class="x-seat is-sold" aria-hidden="true"></span> Unavailable</li>
        <li><span class="x-seat is-free is-vip" aria-hidden="true"></span> VIP</li><li><span class="x-seat is-free is-acc" aria-hidden="true"></span> Accessible (demo)</li>
        <li><span class="x-seat is-free is-best" aria-hidden="true"></span> Best value</li>
      </ul>
    </section>`;
}

function previewCard(lv: LoadedVenue, eventId: string, picks: string[]): Raw {
  const ref = state.preview ? lv.ref(state.preview) : null;
  if (!ref) {
    return html`<div class="x-card x-seatcard"><h2 class="x-h3">Seat details</h2><p class="x-muted">Select a section on the map, then a seat, to see its price, distance and view.</p></div>`;
  }
  const s = info(lv, ref, eventId);
  const picked = picks.includes(s.id);
  const box = vipOf(lv, ref);
  return html`
    <div class="x-card x-seatcard" aria-labelledby="seat-title">
      <h2 id="seat-title" class="x-h3">Section ${s.sectionId} · Row ${s.row} · Seat ${s.number}</h2>
      <p class="x-price">${money(s.price)} <span class="x-muted">per seat${box ? ' (VIP chamber, per guest)' : ''}</span></p>
      <dl class="x-facts x-facts--tight">
        <div><dt>Distance to ${lv.model.data.sport === 'cricket' ? 'boundary' : 'pitch'}</dt><dd>About ${s.distanceToPitch} m</dd></div>
        <div><dt>Viewing angle</dt><dd>About ${s.viewingAngle}° down to the centre</dd></div>
        <div><dt>View</dt><dd>${s.obstructed ? html`${icon('cross')} Partly obstructed` : html`${icon('check')} Clear`} <span class="x-muted">(simulation)</span></dd></div>
        <div><dt>Shade</dt><dd>${s.shaded ? 'Covered (simulation)' : 'Open to the sky (simulation)'}</dd></div>
        ${s.accessible ? html`<div><dt>Access</dt><dd>${icon('access')} Accessible seat (demo rule)</dd></div>` : ''}
        ${box ? html`<div><dt>VIP</dt><dd>${icon('vip')} ${`VIP chamber ${box.index + 1}`} (demo)</dd></div>` : ''}
      </dl>
      <p class="x-demo">${badge('synthetic-demo')} Distances, angles, shade and obstruction come from the demo geometry, not the real stadium.</p>
      <div class="x-actions">
        <button type="button" class="x-btn" id="view-seat">${icon('seat')} View from my seat</button>
        ${s.status === 'sold'
          ? html`<span class="x-status x-status--bad">${icon('cross')} Unavailable</span>`
          : html`<button type="button" class="x-btn ${picked ? '' : 'x-btn--primary'}" id="toggle-pick" data-id="${s.id}">${picked ? 'Remove from booking' : 'Add to booking'}</button>`}
      </div>
      <div id="sim-notice" class="x-notice" hidden></div>
    </div>`;
}

function tray(lv: LoadedVenue, eventId: string, picks: string[]): Raw {
  const lines = picks.flatMap((id) => {
    const r = lv.ref(id);
    return r ? [{ seatId: id, label: lv.tickets.category(r.section).label, price: seatPrice(lv, r) }] : [];
  });
  const p = priceBreakdown(lines);
  const hold = holds.holdFor(lv.venue.id, eventId);
  return html`
    <section class="x-tray" aria-label="Your selection">
      <div class="x-tray__seats">
        <strong>${picks.length ? `${picks.length} seat${picks.length > 1 ? 's' : ''}` : 'No seats yet'}</strong>
        <ul class="x-chips">${picks.map((id) => html`<li class="x-chip"><button type="button" data-unpick="${id}" aria-label="Remove ${id}">${id} ${icon('cross')}</button></li>`)}</ul>
        ${hold ? html`<span class="x-status">${icon('clock')} Held: <span data-countdown="${hold.expiresAt}">${formatCountdown(holds.secondsLeft(hold))}</span></span>` : ''}
      </div>
      <div class="x-tray__total">${picks.length ? html`<span>${money(p.subtotal)} + fees & taxes ${money(p.convenienceFee + p.tax)} = <strong>${money(p.total)}</strong></span>` : html`<span class="x-muted">Up to ${MAX_SEATS} seats</span>`}
        <button type="button" class="x-btn x-btn--primary x-btn--lg" id="continue" ${picks.length ? '' : raw('disabled')}>${session.user ? 'Hold seats & review' : 'Sign in to book'}</button>
      </div>
    </section>`;
}

export async function renderSeats(host: HTMLElement, route: Route): Promise<void> {
  const venue = stadiumById(route.id ?? '');
  if (!venue) return void mount(host, html`<p class="x-empty">Stadium not found. <a href="#/city/bengaluru">Back to Bengaluru</a></p>`);
  if (state.venueId !== venue.id) Object.assign(state, { venueId: venue.id, preview: null, best: [], filters: { maxPrice: null, section: null, vip: false, accessible: false, shade: false, best: false } });
  mount(host, html`<div class="x-skeleton" role="status"><div class="x-skel x-skel--title"></div><div class="x-skel x-skel--block"></div><p>Loading seats…</p></div>`);
  const lv = await loadVenue(venue);
  const ev = eventsFor(venue.id).find((e) => e.id === route.params.get('event')) ?? eventsFor(venue.id)[0];
  const eventId = ev.id;
  let picks = getPicks(venue.id, eventId).filter((id) => lv.ref(id));

  // Picks handed over from the 3D view.
  const add = route.params.get('add');
  const boxIdx = route.params.get('box');
  if (add || boxIdx) {
    const ids = add ? [add] : boxSeats(lv.layout.boxes[Number(boxIdx)] ?? lv.layout.boxes[0]).map((r) => lv.model.id(r));
    const free = ids.filter((id) => {
      const r = lv.ref(id);
      return r && !lv.tickets.isSold(r) && !holds.isSold(venue.id, eventId, id);
    });
    picks = [...new Set([...picks, ...free])].slice(0, MAX_SEATS);
    if (free.length) state.preview = free[0];
    state.filters.section = lv.ref(free[0] ?? '')?.section ?? state.filters.section;
    state.message = boxIdx && ids.length > MAX_SEATS ? `A VIP chamber has ${ids.length} seats; up to ${MAX_SEATS} were added.` : free.length ? `Added ${free.join(', ')} from the 3D view.` : 'That seat is no longer available.';
    setPicks(venue.id, eventId, picks);
    history.replaceState(null, '', `#/seats/${venue.id}?event=${eventId}`);
  }
  if (state.filters.best && !state.best.length) {
    state.best = bestValue(lv.model, lv.tickets, (r) => !!vipOf(lv, r) || holds.isSold(venue.id, eventId, lv.model.id(r))).map((r) => lv.model.id(r));
  }
  if (!state.stage) state.stage = !prefs.reduce3d && webglAvailable() && innerWidth >= 900 ? '3d' : '2d';
  const f = state.filters;

  const sectionClass = (i: number) => {
    const a = lv.tickets.availableCount[i];
    const best = f.best && state.best.some((id) => lv.ref(id)?.section === i);
    const priceOut = f.maxPrice != null && lv.tickets.sectionRange[i][0] > f.maxPrice;
    return `${a === 0 ? 'is-sold' : a < 40 ? 'is-few' : 'is-avail'}${f.section === i ? ' is-current' : ''}${best ? ' is-best' : ''}${priceOut ? ' is-dim' : ''}`;
  };

  mount(
    host,
    html`
    <nav class="x-crumbs" aria-label="Breadcrumb"><a href="#/city/bengaluru">Bengaluru</a> › <a href="#/stadium/${venue.id}?event=${eventId}">${venue.name}</a> › <span aria-current="page">Seats</span></nav>
    <div class="x-venuehead"><div><h1 class="x-h1">Choose seats</h1><p class="x-muted">${ev.title} · ${fmtDate(ev.startsAt)} · ${badge('synthetic-demo', 'Fixture: ')}</p></div></div>
    ${state.message ? html`<p class="x-notice" role="status">${state.message}</p>` : ''}
    ${filtersBar(lv)}
    ${f.best ? html`<section class="x-card x-best" aria-labelledby="best-title"><h2 id="best-title" class="x-h4">${icon('star')} Best value: top ${state.best.length} seats by view quality per rupee</h2>
      <ol class="x-list x-list--plain">${state.best.map((id) => {
        const r = lv.ref(id)!;
        const s = info(lv, r, eventId);
        return html`<li><button type="button" class="x-link" data-preview="${id}">${id}</button> · ${money(s.price)} · ${s.viewingAngle}° · ${s.distanceToPitch} m</li>`;
      })}</ol><p class="x-hint">Ranked on the demo geometry: elevation, side-on view and distance against price. A simulation, not a guarantee.</p></section>` : ''}
    <div class="x-split">
      <div class="x-stagecol">
        <div class="x-toggle" role="group" aria-label="Seat map view">
          <button type="button" data-stage="3d" aria-pressed="${state.stage === '3d'}">3D view</button>
          <button type="button" data-stage="2d" aria-pressed="${state.stage === '2d'}">2D map</button>
        </div>
        <div class="x-stage">
          ${state.stage === '3d'
            ? html`<div class="x-frame"><iframe id="frame3d" title="3D seat view of ${venue.name} (demo layout)" src="${frame3d(lv, state.preview ?? undefined)}"></iframe>
                <div class="x-frame__tools"><button type="button" class="x-btn x-btn--sm" id="reset-view">Reset view</button>
                <button type="button" class="x-btn x-btn--sm" id="skip-fly" hidden>Skip animation</button>
                <span class="x-badge x-badge--demo">◇ ${DEMO_LABEL}</span></div></div>`
            : venueMap(lv, {
                markers: markersFor(lv, ['gate']),
                sectionClass,
                interactiveSections: true,
                sectionLabel: (i) => `Section ${lv.model.sections[i].id}, ${lv.model.tierName(lv.model.sections[i].tier)} tier: ${lv.tickets.availableCount[i]} free, ${lv.tickets.formatRange(lv.tickets.sectionRange[i])}`,
                caption: 'Select a section to see its seats. Demo layout.',
              })}
        </div>
        ${f.section != null ? seatGrid(lv, f.section, eventId, picks) : html`<p class="x-hint">Choose a section on the map or in the Section filter to see rows and seat numbers.</p>`}
      </div>
      <div class="x-panel">${previewCard(lv, eventId, picks)}</div>
    </div>
    ${tray(lv, eventId, picks)}`,
  );
  state.message = '';

  const rerender = (focus?: string) => void renderSeats(host, { ...route, params: new URLSearchParams(`event=${eventId}`) }).then(() => focus && $<HTMLElement>(host, focus)?.focus());
  const frame = $<HTMLIFrameElement>(host, '#frame3d');

  const togglePick = (id: string) => {
    const r = lv.ref(id);
    if (!r || lv.tickets.isSold(r) || holds.isSold(venue.id, eventId, id)) return announce('That seat is unavailable.');
    if (picks.includes(id)) picks = picks.filter((x) => x !== id);
    else if (picks.length >= MAX_SEATS) return announce(`You can pick up to ${MAX_SEATS} seats.`);
    else picks = [...picks, id];
    setPicks(venue.id, eventId, picks);
    announce(`${picks.includes(id) ? 'Added' : 'Removed'} ${id}. ${picks.length} selected.`);
    rerender(`[data-seat="${id}"]`);
  };

  $$<HTMLButtonElement>(host, '[data-stage]').forEach((b) =>
    b.addEventListener('click', () => {
      state.stage = b.dataset.stage as '2d' | '3d';
      if (state.stage === '3d' && !webglAvailable()) state.stage = '2d';
      rerender(`[data-stage="${state.stage}"]`);
    }),
  );
  const budget = $<HTMLInputElement>(host, '#f-budget')!;
  budget.addEventListener('input', () => ($(host, '#f-budget-out')!.textContent = `up to ${money(Number(budget.value))}`));
  budget.addEventListener('change', () => {
    f.maxPrice = Number(budget.value) >= Number(budget.max) ? null : Number(budget.value);
    rerender('#f-budget');
  });
  $<HTMLSelectElement>(host, '#f-section')!.addEventListener('change', (e) => {
    const v = (e.target as HTMLSelectElement).value;
    f.section = v === '' ? null : Number(v);
    rerender('#f-section');
  });
  $$<HTMLInputElement>(host, '[data-f]').forEach((c) =>
    c.addEventListener('change', () => {
      const k = c.dataset.f as 'vip' | 'accessible' | 'shade' | 'best';
      f[k] = c.checked;
      if (k === 'best' && !c.checked) state.best = [];
      if (k === 'vip' && c.checked && lv.layout.boxes[0]) f.section = lv.layout.boxes[0].section;
      rerender(`[data-f="${k}"]`);
    }),
  );
  $$<SVGPathElement>(host, '[data-section]').forEach((p) => {
    const go = () => {
      f.section = Number(p.dataset.section);
      rerender('#grid-title');
    };
    p.addEventListener('click', go);
    p.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), go()));
  });
  $(host, '#grid-close')?.addEventListener('click', () => {
    f.section = null;
    rerender('#f-section');
  });
  const grid = $(host, '.x-seatgrid');
  grid?.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-seat]');
    if (!b) return;
    state.preview = b.dataset.seat!;
    // On narrow screens the seat card sits below the grid: bring it into view.
    void renderSeats(host, { ...route, params: new URLSearchParams(`event=${eventId}`) }).then(() => {
      if (innerWidth < 1024) $(host, '.x-seatcard')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      $<HTMLElement>(host, `[data-seat="${b.dataset.seat}"]`)?.focus({ preventScroll: innerWidth < 1024 });
    });
  });
  grid?.addEventListener('keydown', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-seat]');
    if (b && e.key === ' ') {
      e.preventDefault();
      togglePick(b.dataset.seat!);
    }
  });
  $$<HTMLButtonElement>(host, '[data-preview]').forEach((b) =>
    b.addEventListener('click', () => {
      state.preview = b.dataset.preview!;
      f.section = lv.ref(state.preview)?.section ?? f.section;
      rerender('#seat-title');
    }),
  );
  $(host, '#toggle-pick')?.addEventListener('click', (e) => togglePick((e.currentTarget as HTMLElement).dataset.id!));
  $$<HTMLButtonElement>(host, '[data-unpick]').forEach((b) => b.addEventListener('click', () => togglePick(b.dataset.unpick!)));
  $(host, '#reset-view')?.addEventListener('click', () => postToFrame(frame, { type: 'reset' }));
  $(host, '#skip-fly')?.addEventListener('click', () => postToFrame(frame, { type: 'skip' }));

  $(host, '#view-seat')?.addEventListener('click', () => {
    const id = state.preview!;
    if (!webglAvailable()) {
      const s = info(lv, lv.ref(id)!, eventId);
      const n = $(host, '#sim-notice')!;
      n.hidden = false;
      n.textContent = `3D isn't available on this device. Simulated view from ${id}: about ${s.distanceToPitch} m from the field edge, looking ${s.viewingAngle}° down to the centre, ${s.obstructed ? 'partly obstructed' : 'clear'}. Demo geometry, not a verified real-world view.`;
      return;
    }
    if (state.stage !== '3d' || !frame) {
      state.stage = '3d';
      return rerender('#frame3d');
    }
    postToFrame(frame, { type: 'view-seat', id });
    frame.focus();
  });

  const onMsg = (e: MessageEvent) => {
    if (e.origin !== location.origin || !(e.data as { ssv?: number })?.ssv) return;
    const m = e.data as FromFrame;
    if (m.type === 'ready') postToFrame(frame, { type: 'reduce', on: prefs.reduce3d });
    if (m.type === 'flying') {
      const skip = $(host, '#skip-fly');
      if (skip) skip.hidden = !m.on;
    }
    if (m.type === 'seat-viewed' && m.id !== state.preview) {
      state.preview = m.id;
      const r = lv.ref(m.id);
      const panel = $(host, '.x-panel');
      if (panel && r) panel.innerHTML = previewCard(lv, eventId, picks).html;
      $(host, '#toggle-pick')?.addEventListener('click', (ev) => togglePick((ev.currentTarget as HTMLElement).dataset.id!));
      $(host, '#view-seat')?.addEventListener('click', () => postToFrame(frame, { type: 'view-seat', id: m.id }));
    }
    if (m.type === 'seat-chosen') {
      if (!picks.includes(m.id)) togglePick(m.id);
    }
    if (m.type === 'box-chosen') location.hash = `#/seats/${venue.id}?event=${eventId}&box=${m.index}`;
  };
  window.addEventListener('message', onMsg);
  window.addEventListener('hashchange', () => window.removeEventListener('message', onMsg), { once: true });

  $(host, '#continue')?.addEventListener('click', () => {
    if (!session.user) return void (location.hash = `#/login?next=${encodeURIComponent(`/seats/${venue.id}?event=${eventId}`)}`);
    const res = holds.hold(venue.id, eventId, picks);
    if (!res.ok) {
      state.message = res.reason;
      return rerender('.x-notice');
    }
    location.hash = `#/checkout/${venue.id}?event=${eventId}`;
  });
}
