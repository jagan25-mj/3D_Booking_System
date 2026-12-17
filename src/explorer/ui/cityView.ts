import { cities, eventsFor } from '../context';
import { stadiums } from '../data/bengaluru';
import type { Stadium } from '../model';
import { $, $$, announce, badge, html, icon, mount, sourced, type Raw } from './dom';
import { distanceKm, fmtDate, mapLink, nav } from './shared';

let userPos: { lat: number; lng: number } | null = null;
let view: 'list' | 'map' = 'list';

function card(s: Stadium): Raw {
  const ev = eventsFor(s.id);
  const dist = userPos && s.coordinates.value ? distanceKm(userPos, s.coordinates.value) : null;
  return html`
    <li class="x-card x-venue">
      <div class="x-venue__head">
        <h3 class="x-h3">${s.name}</h3>
        ${badge(s.dataConfidence, 'Data: ')}
      </div>
      ${s.alternateName ? html`<p class="x-muted">Also listed as ${s.alternateName}</p>` : ''}
      <dl class="x-facts">
        <div><dt>Sport</dt><dd>${s.sport}</dd></div>
        <div><dt>Address</dt><dd>${sourced(s.address, (v) => v, 'Address unavailable')}</dd></div>
        <div><dt>Capacity</dt><dd>${s.capacityNote ? html`<span class="x-review">${s.capacityNote}</span>` : sourced(s.capacity, (v) => v.toLocaleString('en-IN'), 'Capacity unavailable')}</dd></div>
        <div><dt>Distance</dt><dd>${dist != null ? `About ${dist.toFixed(1)} km from you (approximate)` : html`<span class="x-muted">Use “Use my location” to see it</span>`}</dd></div>
        <div><dt>Nearest transit</dt><dd>${sourced(s.transportAnchor, (v) => v, 'Not in the source set')}</dd></div>
        <div><dt>Upcoming</dt><dd>${ev.length ? html`${ev.length} demo fixture${ev.length > 1 ? 's' : ''}, next ${fmtDate(ev[0].startsAt)}` : 'No events listed'}</dd></div>
      </dl>
      <div class="x-actions">
        <a class="x-btn x-btn--primary" href="#/stadium/${s.id}">Explore stadium</a>
        <a class="x-btn" href="${mapLink(s)}" target="_blank" rel="noopener">${icon('pin')} Open in Maps</a>
      </div>
    </li>`;
}

/** Schematic plot of venue positions round the city centre. Not a street map. */
function schematic(): Raw {
  const c = cities[0].centre;
  const pts = stadiums.flatMap((s) => (s.coordinates.value ? [{ s, ...s.coordinates.value }] : []));
  const all = userPos ? [...pts.map((p) => ({ lat: p.lat, lng: p.lng })), userPos] : pts;
  const span = Math.max(0.02, ...all.map((p) => Math.max(Math.abs(p.lat - c.lat), Math.abs(p.lng - c.lng)))) * 1.25;
  const X = (lng: number) => 200 + ((lng - c.lng) / span) * 180;
  const Y = (lat: number) => 200 - ((lat - c.lat) / span) * 180;
  return html`
    <figure class="x-card x-schematic">
      <svg viewBox="0 0 400 400" role="img" aria-labelledby="schem-cap">
        <rect width="400" height="400" rx="14" class="x-schematic__bg"/>
        <circle cx="200" cy="200" r="4" class="x-schematic__centre"/>
        <text x="208" y="196" class="x-schematic__label">City centre</text>
        ${pts.map(
          (p, i) => html`<a href="#/stadium/${p.s.id}"><g class="x-schematic__venue">
            <circle cx="${X(p.lng)}" cy="${Y(p.lat)}" r="9"/><text x="${X(p.lng)}" y="${Y(p.lat) + 4}" text-anchor="middle" class="x-schematic__num">${i + 1}</text>
            <text x="${X(p.lng) + 13}" y="${Y(p.lat) + 4}" class="x-schematic__label">${p.s.name}</text></g></a>`,
        )}
        ${userPos ? html`<circle cx="${X(userPos.lng)}" cy="${Y(userPos.lat)}" r="6" class="x-schematic__me"/><text x="${X(userPos.lng) + 10}" y="${Y(userPos.lat) + 4}" class="x-schematic__label">You</text>` : ''}
      </svg>
      <figcaption id="schem-cap" class="x-muted">Schematic, not to scale. Venue positions are approximate. Use “Open in Maps” for directions.</figcaption>
    </figure>`;
}

export function renderCity(host: HTMLElement): void {
  const city = cities[0];
  const upcoming = stadiums.reduce((n, s) => n + eventsFor(s.id).length, 0);
  mount(
    host,
    html`
    <section class="x-hero" aria-labelledby="city-title">
      <div class="x-hero__text">
        <p class="x-eyebrow">City Explorer</p>
        <h1 id="city-title" class="x-h1">Stadiums in ${city.name}</h1>
        <p class="x-lead">${stadiums.length} stadiums · ${upcoming} upcoming demo fixtures · ${city.state}, ${city.country}</p>
      </div>
      <form class="x-cityform" role="search" aria-label="Choose a city">
        <label for="city-search" class="x-label">City</label>
        <div class="x-row">
          <input id="city-search" class="x-input" list="city-list" value="${city.name}" autocomplete="off" aria-describedby="city-hint">
          <datalist id="city-list">${cities.map((c) => html`<option value="${c.name}">`)}</datalist>
          <button type="button" class="x-btn" id="locate">${icon('pin')} Use my location</button>
        </div>
        <p id="city-hint" class="x-hint" aria-live="polite">Bengaluru is the only city in this prototype. More cities can be added as seed files.</p>
      </form>
    </section>
    <section aria-labelledby="venues-title">
      <div class="x-sectionhead">
        <h2 id="venues-title" class="x-h2">Stadiums</h2>
        <div class="x-toggle" role="group" aria-label="Show stadiums as">
          <button type="button" data-view="list" aria-pressed="${view === 'list'}">List</button>
          <button type="button" data-view="map" aria-pressed="${view === 'map'}">Map</button>
        </div>
      </div>
      <div class="x-legend-note">${badge('verified')} ${badge('approximate')} ${badge('unverified')} ${badge('synthetic-demo')}
        <a href="#/data-quality" class="x-link">What these mean</a></div>
      ${view === 'map' ? schematic() : ''}
      <ul class="x-grid" aria-label="Stadiums in ${city.name}">${stadiums.map(card)}</ul>
    </section>`,
  );

  $$<HTMLButtonElement>(host, '[data-view]').forEach((b) =>
    b.addEventListener('click', () => {
      view = b.dataset.view as 'list' | 'map';
      renderCity(host);
      $<HTMLButtonElement>(host, `[data-view="${view}"]`)?.focus();
    }),
  );
  const search = $<HTMLInputElement>(host, '#city-search')!;
  search.addEventListener('change', () => {
    const hit = cities.find((c) => c.name.toLowerCase() === search.value.trim().toLowerCase());
    $(host, '#city-hint')!.textContent = hit ? `Showing ${hit.name}.` : `“${search.value}” is not available yet. Showing Bengaluru.`;
  });
  $(host, '#locate')!.addEventListener('click', () => {
    const hint = $(host, '#city-hint')!;
    if (!navigator.geolocation) return void (hint.textContent = 'Location is not available in this browser.');
    hint.textContent = 'Finding your location…';
    navigator.geolocation.getCurrentPosition(
      (p) => {
        userPos = { lat: p.coords.latitude, lng: p.coords.longitude };
        renderCity(host);
        announce('Distances updated from your location.');
      },
      () => (hint.textContent = 'Could not get your location. Distances stay hidden; everything else works.'),
      { timeout: 8000, maximumAge: 300_000 },
    );
  });
  void nav;
}
