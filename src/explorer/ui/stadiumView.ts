import { eventsFor, getPicks, loadVenue, stadiumById, type LoadedVenue } from '../context';
import { sourcedGates, transportFor } from '../data/bengaluru';
import type { DietTag, FacilityCategory, Gate } from '../model';
import { money } from '../pricing';
import { DEMO_LABEL, FAMILIAR_FOOD } from '../venueLayout';
import { $, $$, announce, badge, html, icon, mount, prefs, raw, sourced, type Raw } from './dom';
import { CATEGORY, fmtDate, frame3d, mapLink, markersFor, postToFrame, PRICE_BAND, venueMap, webglAvailable, type FromFrame, type Route } from './shared';

type Tab = 'seats' | 'gates' | 'facilities' | 'food';
const TABS: Array<[Tab, string]> = [
  ['seats', 'Seats'],
  ['gates', 'Gates & Transport'],
  ['facilities', 'Facilities'],
  ['food', 'Food'],
];
const FACILITY_KINDS: FacilityCategory[] = ['washroom', 'food-court', 'first-aid', 'accessible-entrance', 'vip-chamber'];
const DIETS: DietTag[] = ['vegetarian', 'vegan', 'halal', 'jain', 'gluten-friendly'];

const ui = {
  stage: '' as '' | '2d' | '3d',
  facilityFilter: new Set<FacilityCategory>(FACILITY_KINDS),
  diet: new Set<DietTag>(),
  familiar: '',
  nearSeat: false,
  detail: null as string | null,
};

/** Walking estimate from a gate round the concourse to a section, on the demo geometry. */
export function walkFromGate(lv: LoadedVenue, gate: Gate, section: number): { metres: number; minutes: number; way: string } | null {
  if (!gate.position) return null;
  const c = lv.model.meta[section].centre;
  const a0 = Math.atan2(gate.position.z, gate.position.x);
  const a1 = Math.atan2(c[2], c[0]);
  let d = a1 - a0;
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  const r = Math.hypot(gate.position.x, gate.position.z) - 6;
  const metres = Math.round(Math.abs(d) * r + Math.abs(r - Math.hypot(c[0], c[2])) + c[1] * 1.5);
  return { metres, minutes: Math.max(1, Math.round(metres / 70)), way: Math.abs(d) < 0.15 ? 'straight ahead' : d > 0 ? 'clockwise along the concourse' : 'anticlockwise along the concourse' };
}

function header(lv: LoadedVenue, eventId: string): Raw {
  const s = lv.venue;
  const evs = eventsFor(s.id);
  return html`
    <nav class="x-crumbs" aria-label="Breadcrumb"><a href="#/city/bengaluru">Bengaluru</a> <span aria-hidden="true">›</span> <span aria-current="page">${s.name}</span></nav>
    <div class="x-venuehead">
      <div>
        <h1 class="x-h1">${s.name}</h1>
        <p class="x-muted">${s.sport}${s.alternateName ? ` · also listed as ${s.alternateName}` : ''}</p>
      </div>
      <div class="x-venuehead__cta">
        <label class="x-label" for="event-pick">Event</label>
        <select id="event-pick" class="x-input">${evs.map((e) => html`<option value="${e.id}" ${e.id === eventId ? raw('selected') : ''}>${e.title} — ${fmtDate(e.startsAt)} (demo)</option>`)}</select>
        <a class="x-btn x-btn--primary x-btn--lg" href="#/seats/${s.id}?event=${eventId}">${icon('seat')} Choose seats</a>
      </div>
    </div>`;
}

function infoPanel(lv: LoadedVenue): Raw {
  const s = lv.venue;
  return html`
    <section class="x-card x-info" aria-label="Venue facts">
      <div class="x-info__row"><span class="x-label">Data confidence</span> ${badge(s.dataConfidence)} <span class="x-muted">${s.dataStatus}</span></div>
      <dl class="x-facts">
        <div><dt>Address</dt><dd>${sourced(s.address, (v) => v, 'Address unavailable')}${s.alternateAddresses.length ? html`<br><span class="x-muted">Alternate listing: ${s.alternateAddresses.join('; ')}</span>` : ''}</dd></div>
        <div><dt>Capacity</dt><dd>${s.capacityNote ? html`<span class="x-review">${s.capacityNote}</span>` : sourced(s.capacity, (v) => v.toLocaleString('en-IN'), 'Capacity unavailable')}</dd></div>
        <div><dt>Area</dt><dd>${sourced(s.area, (v) => v, 'Area data unavailable')}</dd></div>
        <div><dt>3D model</dt><dd>${badge('synthetic-demo')} ${lv.model.totalSeats.toLocaleString('en-IN')} seats in the demo model, not the real seat count</dd></div>
      </dl>
      <a class="x-btn x-btn--sm" href="${mapLink(s)}" target="_blank" rel="noopener">${icon('pin')} Open in Maps</a>
    </section>`;
}

function legend(): Raw {
  return html`
    <section class="x-legend" aria-label="Legend">
      <h2 class="x-h4">Legend</h2>
      <ul>
        <li><span class="x-key x-key--avail">${icon('check')}</span> Available</li>
        <li><span class="x-key x-key--few">${icon('clock')}</span> Few left</li>
        <li><span class="x-key x-key--sold">${icon('cross')}</span> Sold out / unavailable</li>
        ${(['gate', ...FACILITY_KINDS] as FacilityCategory[]).map((k) => html`<li><span class="x-key x-key--${k}">${icon(CATEGORY[k].icon)}</span> ${CATEGORY[k].label}</li>`)}
        <li><span class="x-key x-key--band-1">₹</span><span class="x-key x-key--band-2">₹₹</span><span class="x-key x-key--band-3">₹₹₹</span> Food price band</li>
      </ul>
      <p class="x-demo">${badge('synthetic-demo')} Gates, facilities and food: ${DEMO_LABEL}.</p>
    </section>`;
}

function seatsTab(lv: LoadedVenue, eventId: string): Raw {
  const { model, tickets } = lv;
  const rows = model.tierIds.map((tid) => {
    const idx = model.sections.map((s, i) => (s.tier === tid ? i : -1)).filter((i) => i >= 0);
    const free = idx.reduce((n, i) => n + tickets.availableCount[i], 0);
    const lo = Math.min(...idx.map((i) => tickets.sectionRange[i][0]));
    const hi = Math.max(...idx.map((i) => tickets.sectionRange[i][1]));
    return html`<tr><th scope="row">${model.tierName(tid)} tier</th><td>${free.toLocaleString('en-IN')}</td><td>${money(lo)}–${money(hi)}</td></tr>`;
  });
  return html`
    <h2 class="x-h3">Seats</h2>
    <p>Pick a section on the map, compare prices, then preview the view from a seat before you book.</p>
    <table class="x-table"><caption class="sr-only">Availability by tier</caption>
      <thead><tr><th scope="col">Tier</th><th scope="col">Free seats</th><th scope="col">Price</th></tr></thead><tbody>${rows}</tbody></table>
    <h3 class="x-h4">Price categories</h3>
    <ul class="x-chips">${tickets.categories.map((c) => html`<li class="x-chip">${c.label} from ${money(c.price)}</li>`)}</ul>
    <p class="x-demo">${badge('synthetic-demo')} Seat map, prices and availability are demo data for a prototype.</p>
    <a class="x-btn x-btn--primary" href="#/seats/${lv.venue.id}?event=${eventId}">Choose seats</a>`;
}

function gatesTab(lv: LoadedVenue): Raw {
  const real = sourcedGates[lv.venue.id] ?? [];
  const picks = getPicks(lv.venue.id, eventsFor(lv.venue.id)[0]?.id ?? '');
  const section = picks.length ? lv.ref(picks[0])?.section ?? null : null;
  return html`
    <h2 class="x-h3">Gates</h2>
    ${real.length
      ? html`<ul class="x-list">${real.map((g) => html`<li class="x-card"><strong>${g.name}</strong>, ${g.location} ${badge('approximate', 'Named in source · ')}<p class="x-muted">Its position on the 3D model is not mapped; the gate list for this venue is incomplete.</p></li>`)}</ul>`
      : html`<p class="x-muted">No gate names are in the source set for this venue.</p>`}
    <h3 class="x-h4">Demo gates on the model</h3>
    <ul class="x-list">${lv.layout.gates.map((g) => {
      const w = section != null ? walkFromGate(lv, g, section) : null;
      return html`<li class="x-card x-gate" data-focus="${g.gateId}">
        <div class="x-row"><span class="x-key x-key--gate">${icon('gate')}</span><strong>${g.displayName}</strong> ${badge(g.verificationStatus)}</div>
        <p>${g.side !== 'unknown' ? `${g.side} side` : ''} · ${g.accessibility} · Status: not available (demo) · Nearest transport: not verified</p>
        ${w ? html`<p>To section ${lv.model.sections[section!].id}: walk ${w.way}, about ${w.metres} m (${w.minutes} min). <span class="x-muted">Estimated from the demo layout.</span></p>` : ''}
      </li>`;
    })}</ul>
    <h2 class="x-h3">Getting there</h2>
    <ul class="x-list">${transportFor(lv.venue).map(
      (t) => html`<li class="x-card x-transport">
        <div class="x-row"><strong>${t.label}</strong> <span class="x-status">${t.status === 'live' ? 'Live' : t.status === 'estimated' ? 'Estimated' : 'Demo data'}</span></div>
        <dl class="x-facts x-facts--tight">
          <div><dt>Nearest stop or parking</dt><dd>${sourced(t.nearestStop, (v) => v, 'Not verified')}</dd></div>
          <div><dt>Walking time</dt><dd>${t.walkingMinutes.value != null ? html`About ${t.walkingMinutes.value} min ${badge(t.walkingMinutes.confidence)}` : 'Unavailable'}</dd></div>
          <div><dt>Route</dt><dd>${t.route}</dd></div>
          <div><dt>Accessibility</dt><dd>${t.accessibility}</dd></div>
        </dl>
        <a class="x-btn x-btn--sm" href="${t.mapsUrl}" target="_blank" rel="noopener">Open in Maps<span class="sr-only"> for ${t.label}</span></a>
      </li>`,
    )}</ul>
    <p class="x-muted">No live traffic, metro frequency or queue feed is connected.</p>`;
}

function facilitiesTab(lv: LoadedVenue): Raw {
  const list = lv.layout.facilities.filter((f) => ui.facilityFilter.has(f.category));
  return html`
    <h2 class="x-h3">Facilities</h2>
    <fieldset class="x-filters"><legend class="x-label">Show</legend>
      ${FACILITY_KINDS.map((k) => html`<label class="x-check"><input type="checkbox" data-fac="${k}" ${ui.facilityFilter.has(k) ? raw('checked') : ''}> ${icon(CATEGORY[k].icon)} ${CATEGORY[k].label}</label>`)}
    </fieldset>
    <p class="x-demo">${badge('synthetic-demo')} ${DEMO_LABEL}. Placed on the demo model; the real venue's facilities are not in the source set.</p>
    <ul class="x-list">${list.map(
      (f) => html`<li class="x-card" data-focus="${f.id}">
        <div class="x-row"><span class="x-key x-key--${f.category}">${icon(CATEGORY[f.category].icon)}</span><strong>${f.name}</strong> <span class="x-muted">${CATEGORY[f.category].label}</span></div>
        <p>Level: ${f.level} · ${f.accessibility} · ${f.openingStatus}</p>
        <button type="button" class="x-btn x-btn--sm" data-show="${f.id}">Show on map</button>
      </li>`,
    )}</ul>`;
}

function foodTab(lv: LoadedVenue, eventId: string): Raw {
  const picks = getPicks(lv.venue.id, eventId);
  const seat = picks.length ? lv.ref(picks[0]) : null;
  const eye = seat ? lv.model.eye(seat) : null;
  let stalls = lv.layout.food.filter((s) => [...ui.diet].every((d) => s.diet.includes(d)));
  if (ui.familiar) stalls = [...stalls].sort((a, b) => Number(b.families.includes(ui.familiar)) - Number(a.families.includes(ui.familiar)));
  const dist = (p: { x: number; z: number }) => (eye ? Math.hypot(p.x - eye[0], p.z - eye[2]) : 0);
  if (ui.nearSeat && eye) stalls = [...stalls].sort((a, b) => dist(a.position) - dist(b.position));
  return html`
    <h2 class="x-h3">Food</h2>
    <fieldset class="x-filters"><legend class="x-label">Dietary</legend>
      ${DIETS.map((d) => html`<label class="x-check"><input type="checkbox" data-diet="${d}" ${ui.diet.has(d) ? raw('checked') : ''}> ${d}</label>`)}
    </fieldset>
    <div class="x-row x-row--wrap">
      <label class="x-check"><input type="checkbox" id="near-seat" ${ui.nearSeat ? raw('checked') : ''} ${seat ? '' : raw('disabled')}> Food near my seat</label>
      ${seat ? '' : html`<span class="x-hint">Pick a seat first to sort by distance.</span>`}
    </div>
    <label class="x-label" for="familiar">Optional: show cuisines familiar from…</label>
    <select id="familiar" class="x-input"><option value="">No preference</option>${FAMILIAR_FOOD.map((f) => html`<option value="${f.id}" ${ui.familiar === f.id ? raw('selected') : ''}>${f.label}</option>`)}</select>
    <p class="x-hint">A discovery filter you choose. Local Bengaluru specialties are marked with a star.</p>
    <p class="x-demo">${badge('synthetic-demo')} Stall names, locations, prices and queue times are demo data.</p>
    ${stalls.length
      ? html`<ul class="x-list">${stalls.map(
          (s) => html`<li class="x-card x-stall" data-focus="${lv.layout.facilities.find((f) => f.name === s.location)?.id ?? ''}">
          <div class="x-row"><span class="x-key x-key--food-court x-key--band-${s.priceBand}">${icon('fork')}</span><strong>${s.name}</strong>${s.localSpecialty ? html` <span class="x-tag x-tag--local">${icon('star')} Bengaluru specialty</span>` : ''}</div>
          <p>${s.cuisine}</p>
          <p class="x-muted">${PRICE_BAND[s.priceBand]} · ${s.location}${ui.nearSeat && eye ? ` · about ${Math.round(dist(s.position))} m from your seat` : ''} · Queue about ${s.queueMinutes} min (simulated)</p>
          <ul class="x-chips">${s.diet.map((d) => html`<li class="x-chip">${d}</li>`)}</ul>
        </li>`,
        )}</ul>`
      : html`<p class="x-empty">No demo stall matches all of those filters. Clear one to see more.</p>`}`;
}

function detailCard(lv: LoadedVenue, id: string): Raw {
  const gate = lv.layout.gates.find((g) => g.gateId === id);
  if (gate) {
    return html`<div class="x-detail__body"><h3 class="x-h4">${icon('gate')} ${gate.displayName}</h3>${badge(gate.verificationStatus)}
      <p>${gate.accessibility}. Status: not available (demo).</p><p>Nearest transport: not verified. See Gates & Transport for the venue's options.</p>
      <p class="x-muted">Pick a seat to see walking directions from this gate.</p></div>`;
  }
  const f = lv.layout.facilities.find((x) => x.id === id);
  if (!f) return html``;
  const stalls = lv.layout.food.filter((s) => s.location === f.name);
  return html`<div class="x-detail__body"><h3 class="x-h4">${icon(CATEGORY[f.category].icon)} ${f.name}</h3>${badge(f.verificationStatus)}
    <p>${CATEGORY[f.category].label} · ${f.level}</p><p>${f.accessibility}. ${f.openingStatus}.</p>
    ${stalls.length ? html`<ul class="x-list x-list--plain">${stalls.map((s) => html`<li>${s.name} · ${PRICE_BAND[s.priceBand]}</li>`)}</ul>` : ''}</div>`;
}

export async function renderStadium(host: HTMLElement, route: Route): Promise<void> {
  const venue = stadiumById(route.id ?? '');
  if (!venue) {
    mount(host, html`<div class="x-empty"><h1 class="x-h2">Stadium not found</h1><p><a href="#/city/bengaluru">Back to Bengaluru</a></p></div>`);
    return;
  }
  mount(host, html`<div class="x-skeleton" role="status" aria-live="polite"><div class="x-skel x-skel--title"></div><div class="x-skel x-skel--block"></div><p>Loading ${venue.name}…</p></div>`);
  let lv: LoadedVenue;
  try {
    lv = await loadVenue(venue);
  } catch (err) {
    mount(host, html`<div class="x-empty" role="alert"><h1 class="x-h2">Couldn't load the seat map</h1><p>${String((err as Error).message ?? err)}</p><button class="x-btn" onclick="location.reload()">Try again</button></div>`);
    return;
  }
  const tab = (TABS.find(([t]) => t === route.params.get('tab'))?.[0] ?? 'seats') as Tab;
  const eventId = route.params.get('event') ?? eventsFor(venue.id)[0]?.id ?? '';
  if (!ui.stage) ui.stage = !prefs.reduce3d && webglAvailable() && innerWidth >= 900 ? '3d' : '2d';

  const tabBody = () => (tab === 'seats' ? seatsTab(lv, eventId) : tab === 'gates' ? gatesTab(lv) : tab === 'facilities' ? facilitiesTab(lv) : foodTab(lv, eventId));
  const kinds: FacilityCategory[] = tab === 'gates' ? ['gate', 'accessible-entrance'] : tab === 'food' ? ['food-court'] : tab === 'facilities' ? [...ui.facilityFilter] : ['gate'];
  const stage = () =>
    ui.stage === '3d'
      ? html`<div class="x-frame"><iframe id="frame3d" title="3D model of ${venue.name} (demo layout). Drag to orbit, scroll to zoom." src="${frame3d(lv)}" loading="lazy"></iframe>
          <div class="x-frame__tools"><button type="button" class="x-btn x-btn--sm" id="reset-view">Reset view</button>
          <span class="x-badge x-badge--demo">◇ ${DEMO_LABEL}</span></div></div>`
      : venueMap(lv, {
          markers: markersFor(lv, kinds),
          sectionClass: (i) => {
            const a = lv.tickets.availableCount[i];
            return a === 0 ? 'is-sold' : a < 40 ? 'is-few' : 'is-avail';
          },
          sectionLabel: (i) => `Section ${lv.model.sections[i].id}: ${lv.tickets.availableCount[i]} free, ${lv.tickets.formatRange(lv.tickets.sectionRange[i])}`,
          caption: `2D plan of ${venue.name}, demo layout. Select a marker for details.`,
        });

  mount(
    host,
    html`
    ${header(lv, eventId)}
    <div class="x-split">
      <div class="x-stagecol">
        <div class="x-toggle" role="group" aria-label="Stadium view">
          <button type="button" data-stage="3d" aria-pressed="${ui.stage === '3d'}">3D view</button>
          <button type="button" data-stage="2d" aria-pressed="${ui.stage === '2d'}">2D map</button>
        </div>
        <div class="x-stage" id="stage">${stage()}
          <div class="x-detail" id="detail" ${ui.detail ? '' : raw('hidden')} role="dialog" aria-label="Details">
            <button type="button" class="x-close" id="detail-close" aria-label="Close details">${icon('cross')}</button>
            <div id="detail-body">${ui.detail ? detailCard(lv, ui.detail) : ''}</div>
          </div>
        </div>
        ${legend()}
        ${infoPanel(lv)}
      </div>
      <div class="x-panel">
        <div role="tablist" aria-label="Stadium information" class="x-tabs">
          ${TABS.map(([t, label]) => html`<a role="tab" id="tab-${t}" href="#/stadium/${venue.id}?tab=${t}&event=${eventId}" aria-selected="${t === tab}" aria-controls="tabpanel" tabindex="${t === tab ? 0 : -1}">${label}</a>`)}
        </div>
        <div id="tabpanel" role="tabpanel" aria-labelledby="tab-${tab}" tabindex="0" class="x-tabpanel">${tabBody()}</div>
      </div>
    </div>`,
  );

  const rerender = (keepFocus?: string) => {
    void renderStadium(host, route).then(() => keepFocus && $<HTMLElement>(host, keepFocus)?.focus());
  };
  $$<HTMLButtonElement>(host, '[data-stage]').forEach((b) =>
    b.addEventListener('click', () => {
      ui.stage = b.dataset.stage as '2d' | '3d';
      if (ui.stage === '3d' && !webglAvailable()) {
        ui.stage = '2d';
        announce('3D is not available on this device. Showing the 2D map.');
      }
      rerender(`[data-stage="${ui.stage}"]`);
    }),
  );
  $<HTMLSelectElement>(host, '#event-pick')?.addEventListener('change', (e) => {
    location.hash = `#/stadium/${venue.id}?tab=${tab}&event=${(e.target as HTMLSelectElement).value}`;
  });
  // Arrow keys move between tabs.
  $$<HTMLAnchorElement>(host, '[role="tab"]').forEach((a, i, all) =>
    a.addEventListener('keydown', (e) => {
      const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!k) return;
      e.preventDefault();
      const next = all[(i + k + all.length) % all.length];
      next.focus();
      next.click();
    }),
  );
  const frame = $<HTMLIFrameElement>(host, '#frame3d');
  $(host, '#reset-view')?.addEventListener('click', () => postToFrame(frame, { type: 'reset' }));
  const frameKinds: Record<Tab, string[]> = {
    seats: ['gate'],
    gates: ['gate', 'accessible', 'parking'],
    facilities: [...ui.facilityFilter].map((k) => ({ washroom: 'washroom', 'food-court': 'food', 'first-aid': 'firstaid', 'accessible-entrance': 'accessible', 'vip-chamber': 'vip', gate: 'gate' })[k]),
    food: ['food'],
  };

  const onMsg = (e: MessageEvent) => {
    if (e.origin !== location.origin || !(e.data as { ssv?: number })?.ssv) return;
    const m = e.data as FromFrame;
    // The viewer says 'ready' once it has booted; only then can it take settings.
    if (m.type === 'ready') {
      postToFrame(frame, { type: 'reduce', on: prefs.reduce3d });
      postToFrame(frame, { type: 'facilities', on: true, kinds: frameKinds[tab] });
    }
    if (m.type === 'seat-chosen') location.hash = `#/seats/${venue.id}?event=${eventId}&add=${encodeURIComponent(m.id)}`;
    if (m.type === 'box-chosen') location.hash = `#/seats/${venue.id}?event=${eventId}&box=${m.index}`;
  };
  window.addEventListener('message', onMsg);
  window.addEventListener('hashchange', () => window.removeEventListener('message', onMsg), { once: true });

  const openDetail = (id: string) => {
    ui.detail = id;
    $(host, '#detail-body')!.innerHTML = detailCard(lv, id).html;
    $(host, '#detail')!.hidden = false;
    $<HTMLButtonElement>(host, '#detail-close')!.focus();
  };
  $$<SVGGElement>(host, '[data-marker]').forEach((g) => {
    const go = () => openDetail(g.dataset.marker!);
    g.addEventListener('click', go);
    g.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), go()));
  });
  $(host, '#detail-close')?.addEventListener('click', () => {
    const was = ui.detail;
    ui.detail = null;
    $(host, '#detail')!.hidden = true;
    if (was) $<HTMLElement>(host, `[data-marker="${was}"]`)?.focus();
  });
  $$<HTMLButtonElement>(host, '[data-show]').forEach((b) =>
    b.addEventListener('click', () => {
      ui.stage = '2d';
      ui.detail = b.dataset.show!;
      rerender(`[data-marker="${b.dataset.show}"]`);
    }),
  );
  $$<HTMLInputElement>(host, '[data-fac]').forEach((c) =>
    c.addEventListener('change', () => {
      const k = c.dataset.fac as FacilityCategory;
      if (c.checked) ui.facilityFilter.add(k);
      else ui.facilityFilter.delete(k);
      rerender(`[data-fac="${k}"]`);
    }),
  );
  $$<HTMLInputElement>(host, '[data-diet]').forEach((c) =>
    c.addEventListener('change', () => {
      const d = c.dataset.diet as DietTag;
      if (c.checked) ui.diet.add(d);
      else ui.diet.delete(d);
      rerender(`[data-diet="${d}"]`);
    }),
  );
  $<HTMLInputElement>(host, '#near-seat')?.addEventListener('change', (e) => {
    ui.nearSeat = (e.target as HTMLInputElement).checked;
    rerender('#near-seat');
  });
  $<HTMLSelectElement>(host, '#familiar')?.addEventListener('change', (e) => {
    ui.familiar = (e.target as HTMLSelectElement).value;
    rerender('#familiar');
  });
}
