import { findFacilities, type Facility as Built } from '../data/facilities';
import type { SeatRef, Stadium as Model } from '../data/loadData';
import type { Tickets } from '../data/tickets';
import { viewNotes } from '../data/viewNotes';
import { findVipBoxes, type VipBox } from '../data/vipBoxes';
import { seatNumbers, sectionArea } from '../ui/labels';
import type { DietTag, Facility, FoodStall, Gate, PriceBand, Seat, SeatSection, Stadium } from './model';

/**
 * Everything inside the venue that the source set does not give: gates, washrooms, food courts,
 * first aid, accessible entrances and VIP chambers. All of it is worked out from the DEMO 3D
 * geometry and is labelled synthetic-demo. Nothing here describes the real building.
 */

export const DEMO_LABEL = 'Demo layout — not verified';

const sideOf = (x: number, z: number): Gate['side'] => {
  const a = Math.atan2(z, x);
  if (Math.abs(a) < Math.PI / 4) return 'E';
  if (Math.abs(a) > (3 * Math.PI) / 4) return 'W';
  return a > 0 ? 'S' : 'N';
};

/** Moves a point a few metres in towards the middle of the bowl (onto the concourse). */
const inward = (x: number, z: number, by: number) => {
  const d = Math.hypot(x, z) || 1;
  return { x: x - (x / d) * by, z: z - (z / d) * by };
};

export interface VenueLayout {
  gates: Gate[];
  facilities: Facility[];
  food: FoodStall[];
  boxes: VipBox[];
  built: Built[];
}

const STALLS: Array<{ name: string; cuisine: string; families: string[]; diet: DietTag[]; band: PriceBand; local: boolean }> = [
  { name: 'Tiffin counter', cuisine: 'South Indian tiffin: idli, vada, masala dosa', families: ['south-indian'], diet: ['vegetarian', 'gluten-friendly'], band: 1, local: true },
  { name: 'Bisi bele bath stall', cuisine: 'Karnataka rice dishes: bisi bele bath, puliyogare', families: ['south-indian'], diet: ['vegetarian', 'vegan'], band: 1, local: true },
  { name: 'Mangalore snacks', cuisine: 'Mangalore buns, goli baje', families: ['south-indian'], diet: ['vegetarian'], band: 1, local: true },
  { name: 'North Indian thali', cuisine: 'Rajma chawal, chole, rotis', families: ['north-indian'], diet: ['vegetarian', 'jain'], band: 2, local: false },
  { name: 'Biryani point', cuisine: 'Chicken and vegetable biryani', families: ['north-indian', 'south-indian', 'middle-eastern'], diet: ['halal'], band: 2, local: false },
  { name: 'Grill & wraps', cuisine: 'Shawarma, falafel wraps', families: ['middle-eastern'], diet: ['halal'], band: 2, local: false },
  { name: 'Noodle bar', cuisine: 'Hakka noodles, momos', families: ['east-asian'], diet: ['vegetarian'], band: 2, local: false },
  { name: 'Burgers & fries', cuisine: 'Burgers, fries, veggie burgers', families: ['western'], diet: ['vegetarian'], band: 2, local: false },
  { name: 'Pizza slice', cuisine: 'Pizza by the slice', families: ['western'], diet: ['vegetarian'], band: 3, local: false },
  { name: 'Fresh juice & filter coffee', cuisine: 'Juices, filter coffee, tender coconut', families: ['south-indian', 'north-indian', 'western', 'east-asian', 'middle-eastern'], diet: ['vegetarian', 'vegan', 'jain', 'gluten-friendly'], band: 1, local: true },
];

/** Optional discovery filter: cuisine families, never a guess about the visitor. */
export const FAMILIAR_FOOD: Array<{ id: string; label: string }> = [
  { id: 'south-indian', label: 'South Indian' },
  { id: 'north-indian', label: 'North Indian' },
  { id: 'east-asian', label: 'East Asian' },
  { id: 'middle-eastern', label: 'Middle Eastern' },
  { id: 'western', label: 'European / American' },
];

let seed = 7;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

export function buildLayout(venue: Stadium, model: Model, tickets: Tickets): VenueLayout {
  seed = venue.id.length * 97 + 7;
  const built = findFacilities(model.data);
  const builtGates = built.filter((f) => f.kind === 'gate');

  const gates: Gate[] = builtGates.map((g, i) => {
    const letter = g.name.replace('Gate ', '');
    return {
      gateId: `demo-${letter}`,
      displayName: `Demo Gate ${letter}`,
      side: sideOf(g.x, g.z),
      accessibility: i % 2 === 0 ? 'Step-free entrance (demo)' : 'Steps at entrance (demo)',
      nearestTransportMode: null,
      walkingMinutes: null,
      status: 'unknown',
      verificationStatus: 'synthetic-demo',
      position: { x: g.x, z: g.z },
    };
  });

  const facilities: Facility[] = [];
  const demo = { verificationStatus: 'synthetic-demo' as const, openingStatus: 'Opening hours not available (demo)' };
  built
    .filter((f) => f.kind === 'washroom')
    .forEach((w, i) =>
      facilities.push({
        id: `wc-${i + 1}`,
        category: 'washroom',
        name: `Washrooms ${i + 1}`,
        level: 'Concourse, behind the lower tier',
        accessibility: i % 2 === 0 ? 'Includes an accessible washroom (demo)' : 'Accessible washroom not marked (demo)',
        position: { x: w.x, y: w.y, z: w.z },
        ...demo,
      }),
    );
  builtGates.forEach((g, i) => {
    const p = inward(g.x, g.z, 8);
    facilities.push({ id: `food-${i + 1}`, category: 'food-court', name: `Food court ${i + 1}`, level: 'Ground-level concourse', accessibility: 'Step-free counter (demo)', position: { x: p.x, y: 0, z: p.z }, ...demo });
    if (i % 2 === 0) {
      facilities.push({ id: `acc-${i + 1}`, category: 'accessible-entrance', name: `Accessible entrance at Demo Gate ${g.name.slice(5)}`, level: 'Ground level', accessibility: 'Step-free route and drop-off (demo)', position: { x: g.x, y: 0, z: g.z }, ...demo });
    }
  });
  [0, Math.floor(builtGates.length / 2)].forEach((gi, i) => {
    const g = builtGates[gi];
    if (!g || (i === 1 && gi === 0)) return;
    const p = inward(g.x, g.z, 14);
    facilities.push({ id: `aid-${i + 1}`, category: 'first-aid', name: `First aid ${i + 1}`, level: 'Ground-level concourse', accessibility: 'Step-free (demo)', position: { x: p.x, y: 0, z: p.z }, ...demo });
  });

  const boxes = findVipBoxes(model, tickets);
  boxes.forEach((b) => {
    const [x, y, z] = model.eye(b.view);
    facilities.push({ id: `vip-${b.index + 1}`, category: 'vip-chamber', name: `VIP chamber ${b.index + 1}`, level: `${model.tierName(model.sections[b.section].tier)} tier`, accessibility: 'Lift access not verified (demo)', position: { x, y, z }, ...demo });
  });

  const courts = facilities.filter((f) => f.category === 'food-court');
  const food: FoodStall[] = STALLS.map((s, i) => {
    const court = courts[i % Math.max(1, courts.length)];
    return {
      id: `stall-${i + 1}`,
      name: `${s.name} (demo stall)`,
      cuisine: s.cuisine,
      families: s.families,
      diet: s.diet,
      priceBand: s.band,
      location: court?.name ?? 'Concourse',
      position: court?.position ?? { x: 0, y: 0, z: 0 },
      queueMinutes: 2 + Math.round(rand() * 12),
      queueStatus: 'demo-data',
      verificationStatus: 'synthetic-demo',
      localSpecialty: s.local,
    };
  });

  return { gates, facilities, food, boxes, built };
}

/** Sections with live availability and price range, for lists and the 2D map. */
export function sectionSummaries(model: Model, tickets: Tickets): SeatSection[] {
  return model.sections.map((s, i) => ({
    id: s.id,
    index: i,
    tier: model.tierName(s.tier),
    stand: sectionArea(model, s),
    zone: s.zone,
    seatCount: model.meta[i].seatCount,
    available: tickets.availableCount[i],
    priceRange: tickets.sectionRange[i],
  }));
}

/**
 * View quality in [0, 1] from the demo geometry: a comfortable elevation (about 15–30° down to the
 * centre), facing the long side, and not too far. A heuristic for "Best value", not a measured view.
 */
export function viewQuality(model: Model, ref: SeatRef): { quality: number; angle: number; toCentre: number } {
  const [x, y, z] = model.eye(ref);
  const toCentre = Math.hypot(x, z);
  const angle = (Math.atan2(y, toCentre) * 180) / Math.PI;
  const elev = Math.max(0, 1 - Math.abs(angle - 22) / 25);
  const len = model.data.pitch.length / 2;
  const side = Math.abs(z) / (Math.abs(z) + Math.abs(x) * (model.data.pitch.width / (2 * len)) + 1e-6);
  const dist = Math.max(0, 1 - Math.max(0, toCentre - 50) / 120);
  return { quality: 0.4 * elev + 0.35 * side + 0.25 * dist, angle, toCentre };
}

export function seatInfo(model: Model, tickets: Tickets, ref: SeatRef, opts: { vip: boolean; held: boolean; soldHere: boolean }): Seat {
  const n = seatNumbers(model, ref);
  const notes = viewNotes(model, ref);
  const { quality, angle } = viewQuality(model, ref);
  const price = tickets.price(ref);
  const obstructed = (notes.clearance != null && notes.clearance < 0) || notes.dugout;
  const sold = tickets.isSold(ref) || opts.soldHere;
  const section = model.sections[ref.section];
  const row = section.rows[ref.row];
  // Demo rule: the two end seats of the front row of each front-tier section are marked accessible.
  const accessible = section.tier === model.tierIds[0] && ref.row === 0 && (ref.seat < 2 || ref.seat >= row.seats.length - 2);
  return {
    id: model.id(ref),
    sectionId: n.section,
    row: n.row,
    number: n.seat,
    price,
    status: sold ? 'sold' : opts.held ? 'held' : 'available',
    vip: opts.vip,
    accessible,
    shaded: notes.covered != null,
    distanceToPitch: Math.round(notes.toPitch),
    viewingAngle: Math.round(angle),
    obstructed,
    valueScore: ((obstructed ? 0.5 : 1) * quality * 1000) / Math.max(1, price),
  };
}

/** Every seat of a box, as refs. */
export function boxSeats(box: VipBox): SeatRef[] {
  return box.rows.flatMap((r) => Array.from({ length: r.to - r.from }, (_, k) => ({ section: box.section, row: r.row, seat: r.from + k })));
}

/**
 * The five free seats with the best view-quality-per-rupee across the venue. Candidates are ranked
 * cheaply first, then the top ones get the full sightline check so an obstructed seat drops out.
 */
export function bestValue(model: Model, tickets: Tickets, exclude: (ref: SeatRef) => boolean, count = 5): SeatRef[] {
  const cands: Array<{ ref: SeatRef; score: number }> = [];
  model.sections.forEach((s, si) =>
    s.rows.forEach((row, ri) =>
      row.seats.forEach((_, k) => {
        const ref = { section: si, row: ri, seat: k };
        if (tickets.isSold(ref) || exclude(ref)) return;
        cands.push({ ref, score: viewQuality(model, ref).quality / Math.max(1, tickets.price(ref)) });
      }),
    ),
  );
  cands.sort((a, b) => b.score - a.score);
  const out: SeatRef[] = [];
  for (const c of cands.slice(0, 200)) {
    const n = viewNotes(model, c.ref);
    if ((n.clearance != null && n.clearance < 0) || n.dugout) continue;
    // Spread the picks over different sections so the five are real alternatives.
    if (out.filter((r) => r.section === c.ref.section).length >= 1) continue;
    out.push(c.ref);
    if (out.length === count) break;
  }
  return out;
}
