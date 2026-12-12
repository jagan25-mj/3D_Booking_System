import type { SeatRef, Stadium } from './loadData';
import { wordsFor } from './sport';
import type { Tickets } from './tickets';
import type { StadiumData } from './types';

/** Rows of seats in each box. */
const BOX_ROWS = 2;
/** Roughly this many seats across a box. */
const BOX_WIDTH_SEATS = 7;
/** Sections of the main stand, nearest halfway, given over to boxes. */
const BOX_SECTIONS = 4;

/** Seats of one row that belong to a box: seat indexes from, up to but not including, to. */
export interface BoxRow {
  row: number;
  from: number;
  to: number;
}

/**
 * A hospitality box: a glazed balcony on halfway in the main stand, at the front of its second tier
 * (or the back of its only tier), with its own rows of padded seats. It is sold whole, at a price per guest.
 */
export interface VipBox {
  /** 0-based, in order along the stand from left to right as seen from the pitch. */
  index: number;
  /** "Box 1", "Box 2"… */
  name: string;
  section: number;
  rows: BoxRow[];
  /** Where its view is shown from: the middle seat of its front row. */
  view: SeatRef;
  guests: number;
  pricePerGuest: number;
  sold: boolean;
}

const VIP_PERKS = [
  'Private glazed box with padded seats',
  'Three-course dinner and drinks included',
  'Lounge access from two hours before kick-off',
];

/** The perks of a box at this venue. */
export function vipPerks(data: Pick<StadiumData, 'sport'>): string[] {
  return [...VIP_PERKS, wordsFor(data).perk];
}

/**
 * The stand with the team dugouts in front of it (or the north stand), as its section side.
 * Sections there face the pitch from the same side of halfway as the dugouts.
 */
function mainSide(stadium: Stadium): 'N' | 'S' {
  const dugout = stadium.data.shell?.dugouts?.[0];
  if (!dugout) return stadium.sections.some((s) => s.side === 'N' && s.zone === 'sideline') ? 'N' : 'S';
  const north = stadium.sections.findIndex((s) => s.side === 'N');
  if (north < 0) return 'S';
  return Math.sign(stadium.meta[north].centre[2]) === Math.sign(dugout.z) ? 'N' : 'S';
}

/**
 * Works the boxes out from the seat data alone, so every venue gets some without a config change:
 * the front rows of the sideline sections nearest halfway in the main stand's second tier (the back
 * rows if the stand has only one tier), split across into boxes of about seven seats. Their seats
 * are sold with the box, not one by one, so this also marks them sold or free in `tickets`.
 */
export function findVipBoxes(stadium: Stadium, tickets: Tickets): VipBox[] {
  const side = mainSide(stadium);
  // The main stand's own tiers, front to back: a stand may have fewer tiers than the stadium.
  const tiers = stadium.tierIds.filter((t) => stadium.sections.some((s) => s.side === side && s.zone === 'sideline' && s.tier === t));
  if (!tiers.length) return [];
  const tier = tiers[Math.min(1, tiers.length - 1)];
  const candidates = stadium.sections
    .map((s, i) => ({ s, i }))
    // Only blocks at the very front of the tier: in a tier split into bands, one further back
    // would have other fans in front of its box.
    .filter(({ s }) => s.zone === 'sideline' && s.side === side && s.tier === tier && !s.rowOffset && s.rows.length > BOX_ROWS)
    .sort((a, b) => Math.abs(stadium.meta[a.i].centre[0]) - Math.abs(stadium.meta[b.i].centre[0]))
    .slice(0, BOX_SECTIONS)
    // Left to right along the stand as seen from the pitch: seats in a row run that way.
    .sort((a, b) => {
      const ta = stadium.tuple({ section: a.i, row: 0, seat: 0 });
      const tb = stadium.tuple({ section: b.i, row: 0, seat: 0 });
      // Right-hand direction for someone facing the pitch, from the seat's yaw.
      const right = (t: typeof ta) => -Math.cos(t[4]) * t[1] + Math.sin(t[4]) * t[3];
      return right(ta) - right(tb);
    });

  const boxes: VipBox[] = [];
  for (const { s, i: section } of candidates) {
    // Over a lower tier, the front rows have a clear view. A stand of one tier starts at pitch
    // level, behind the dugouts and the players' tunnel, so its boxes go at the back instead.
    const all = s.rows.map((_, k) => k);
    const rows = tiers.length > 1 ? all.slice(0, BOX_ROWS) : all.slice(-BOX_ROWS);
    const front = s.rows[rows[0]].seats.length;
    const across = Math.max(1, Math.round(front / BOX_WIDTH_SEATS));
    for (let b = 0; b < across; b++) {
      const boxRows = rows.map((row) => {
        const n = s.rows[row].seats.length;
        return { row, from: Math.round((n * b) / across), to: Math.round((n * (b + 1)) / across) };
      });
      const first = boxRows[0];
      const view = { section, row: first.row, seat: Math.floor((first.from + first.to - 1) / 2) };
      let top = 0;
      let guests = 0;
      for (const r of boxRows) {
        guests += r.to - r.from;
        for (let k = r.from; k < r.to; k++) top = Math.max(top, tickets.price({ section, row: r.row, seat: k }));
      }
      const index = boxes.length;
      boxes.push({
        index,
        name: `Box ${index + 1}`,
        section,
        rows: boxRows,
        view,
        guests,
        // Hospitality: well over twice the dearest seat in the box, in steps of 5.
        pricePerGuest: Math.round((top * 2.2 + 150) / 5) * 5,
        // Mock availability: every fourth box is already taken.
        sold: index % 4 === 3,
      });
    }
  }

  for (const box of boxes) tickets.setSold(box.section, boxInstances(stadium, box), box.sold);
  return boxes;
}

/** Seat instance indexes of every seat in a box. */
function boxInstances(stadium: Stadium, box: VipBox): number[] {
  return box.rows.flatMap((r) =>
    Array.from({ length: r.to - r.from }, (_, k) => stadium.instanceIndex({ section: box.section, row: r.row, seat: r.from + k })),
  );
}

/** Mark a box, and every seat in it, sold (after a booking). */
export function sellBox(stadium: Stadium, tickets: Tickets, box: VipBox): void {
  box.sold = true;
  tickets.setSold(box.section, boxInstances(stadium, box), true);
}

/** Looks up which box, if any, a seat belongs to. */
export class VipBoxes {
  private readonly bySection = new Map<number, VipBox[]>();

  constructor(readonly boxes: VipBox[]) {
    for (const b of boxes) {
      const list = this.bySection.get(b.section) ?? [];
      list.push(b);
      this.bySection.set(b.section, list);
    }
  }

  boxOf(ref: SeatRef | null): VipBox | null {
    if (!ref) return null;
    for (const b of this.bySection.get(ref.section) ?? []) {
      if (b.rows.some((r) => r.row === ref.row && ref.seat >= r.from && ref.seat < r.to)) return b;
    }
    return null;
  }

  /** The free box nearest to `from` along the stand (by index), or the first free one. */
  nearestFree(from = 0): VipBox | null {
    const free = this.boxes.filter((b) => !b.sold);
    free.sort((a, b) => Math.abs(a.index - from) - Math.abs(b.index - from));
    return free[0] ?? null;
  }

  /** The next free box after (or before, with step -1) `box`, wrapping round. */
  step(box: VipBox, step: 1 | -1): VipBox {
    const n = this.boxes.length;
    for (let k = 1; k <= n; k++) {
      const b = this.boxes[(((box.index + step * k) % n) + n) % n];
      if (!b.sold) return b;
    }
    return box;
  }
}
