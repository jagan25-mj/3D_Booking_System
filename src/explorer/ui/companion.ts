import type { SeatRef } from '../../data/loadData';
import type { LoadedVenue } from '../context';
import type { FacilityCategory } from '../model';
import { badge, html, icon, type Raw } from './dom';
import { CATEGORY, PRICE_BAND } from './shared';

const KINDS: FacilityCategory[] = ['washroom', 'food-court', 'first-aid', 'accessible-entrance', 'vip-chamber'];

/** The nearest facility of each kind to a seat, as cards. Distances are straight-line on the demo model. */
export function nearestFacilityCards(lv: LoadedVenue, ref: SeatRef): Raw {
  const [x, , z] = lv.model.eye(ref);
  const cards = KINDS.flatMap((k) => {
    const list = lv.layout.facilities.filter((f) => f.category === k);
    if (!list.length) return [];
    const near = list.reduce((a, b) => (Math.hypot(b.position.x - x, b.position.z - z) < Math.hypot(a.position.x - x, a.position.z - z) ? b : a));
    const d = Math.round(Math.hypot(near.position.x - x, near.position.z - z));
    const stalls = lv.layout.food.filter((s) => s.location === near.name);
    return [
      html`<li class="x-card"><div class="x-row"><span class="x-key x-key--${k}">${icon(CATEGORY[k].icon)}</span><strong>${CATEGORY[k].label}</strong> <span class="x-muted">${near.name} · about ${d} m</span></div>
        <p>${near.level} · ${near.accessibility}</p>
        ${stalls.length ? html`<p>${stalls.map((s) => `${s.name.replace(' (demo stall)', '')} (${PRICE_BAND[s.priceBand]}, queue ~${s.queueMinutes} min)`).join(' · ')} <span class="x-status">Simulated queue</span></p>` : ''}
      </li>`,
    ];
  });
  return html`<h3 class="x-h4">Near your seat</h3><p class="x-demo">${badge('synthetic-demo')} Facilities and queue times are demo data, not live.</p><ul class="x-list">${cards}</ul>`;
}
