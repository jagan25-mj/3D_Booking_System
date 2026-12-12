import type { SeatRef } from './loadData';
import type { Tickets } from './tickets';
import type { VipBox } from './vipBoxes';

/** How long a chosen seat or box is held while the fan checks out. */
export const HOLD_MS = 10 * 60 * 1000;
/** Booking fee per seat ticket; hospitality has none. */
export const SEAT_FEE = 3;

/** What is being bought: one seat, or a whole VIP box. */
export type Item = { kind: 'seat'; seat: SeatRef } | { kind: 'box'; box: VipBox };

export interface PriceLine {
  label: string;
  amount: number;
}

export interface Quote {
  title: string;
  /** Where it is, e.g. "Section 214 · Row 12 · Seat 7". */
  place: string;
  lines: PriceLine[];
  total: number;
}

export interface Order {
  /** Booking reference, e.g. "SSV-7F3K2Q". */
  ref: string;
  item: Item;
  quote: Quote;
  name: string;
  email: string;
  method: 'card' | 'wallet';
  placedAt: number;
}

export function quote(item: Item, tickets: Tickets, seatLabel: (ref: SeatRef) => string): Quote {
  if (item.kind === 'box') {
    const b = item.box;
    const total = b.pricePerGuest * b.guests;
    return {
      title: `VIP ${b.name}`,
      place: `${b.guests} guests · hospitality included`,
      lines: [
        { label: `${b.guests} guests × ${tickets.format(b.pricePerGuest)}`, amount: total },
        { label: 'Booking fee', amount: 0 },
      ],
      total,
    };
  }
  const price = tickets.price(item.seat);
  return {
    title: `${tickets.category(item.seat.section).label} ticket`,
    place: seatLabel(item.seat),
    lines: [
      { label: 'Ticket', amount: price },
      { label: 'Booking fee', amount: SEAT_FEE },
    ],
    total: price + SEAT_FEE,
  };
}

/** A short, readable booking reference: no 0/O or 1/I to mix up. */
export function bookingRef(rand: () => number = Math.random): string {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = 'SSV-';
  for (let i = 0; i < 6; i++) s += abc[Math.floor(rand() * abc.length)];
  return s;
}

/** "9:05" for a hold with 9 minutes 5 seconds left. */
export function formatHold(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * A ticket code drawn like a QR code (finder squares and a pattern from the reference), for the
 * look of a mobile ticket. It is not a real QR code and does not scan.
 */
export function ticketCodeSvg(ref: string, size = 25): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < ref.length; i++) h = Math.imul(h ^ ref.charCodeAt(i), 0x01000193);
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), h | 1);
    h ^= h + Math.imul(h ^ (h >>> 7), h | 61);
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
  };
  const finder = (x: number, y: number, cx: number, cy: number) => {
    const dx = x - cx;
    const dy = y - cy;
    if (dx < 0 || dy < 0 || dx > 7 || dy > 7) return null;
    if (dx === 7 || dy === 7) return false;
    const ring = Math.min(dx, dy, 6 - dx, 6 - dy);
    return ring !== 1;
  };
  let cells = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const f = finder(x, y, 0, 0) ?? finder(size - 1 - x, y, 0, 0) ?? finder(x, size - 1 - y, 0, 0);
      const on = f ?? rand() < 0.48;
      if (on) cells += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`;
    }
  }
  return `<svg viewBox="-2 -2 ${size + 4} ${size + 4}" role="img" aria-label="Ticket code (demo)"><rect x="-2" y="-2" width="${size + 4}" height="${size + 4}" fill="#fff"/><g fill="#111">${cells}</g></svg>`;
}
