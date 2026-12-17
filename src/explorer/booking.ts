import type { BookingState, SeatHold } from './model';

/** Seats stay held this long while the fan checks out. */
export const HOLD_SECONDS = 600;
export const MAX_SEATS = 6;

/** The forward path a demo booking takes; each step may only move to the next. */
export const FLOW: BookingState[] = [
  'SEATS_SELECTED',
  'SEATS_HELD',
  'PAYMENT_INITIATED',
  'PAYMENT_AUTHORISED',
  'PAYMENT_SUCCESS',
  'TICKET_ISSUED',
  'CONFIRMATION_SENT',
];

export type BookingEvent =
  | { type: 'HOLD' }
  | { type: 'PAY' }
  | { type: 'AUTHORISE' }
  | { type: 'SUCCEED' }
  | { type: 'ISSUE' }
  | { type: 'CONFIRM' }
  | { type: 'EXPIRE' }
  | { type: 'RELEASE' };

const NEXT: Partial<Record<BookingState, Partial<Record<BookingEvent['type'], BookingState>>>> = {
  SEATS_SELECTED: { HOLD: 'SEATS_HELD', RELEASE: 'RELEASED' },
  SEATS_HELD: { PAY: 'PAYMENT_INITIATED', EXPIRE: 'HOLD_EXPIRED', RELEASE: 'RELEASED' },
  PAYMENT_INITIATED: { AUTHORISE: 'PAYMENT_AUTHORISED', EXPIRE: 'HOLD_EXPIRED' },
  PAYMENT_AUTHORISED: { SUCCEED: 'PAYMENT_SUCCESS' },
  PAYMENT_SUCCESS: { ISSUE: 'TICKET_ISSUED' },
  TICKET_ISSUED: { CONFIRM: 'CONFIRMATION_SENT' },
};

/** Next state, or the same state when the event does not apply (callers can compare). */
export function transition(state: BookingState, event: BookingEvent): BookingState {
  return NEXT[state]?.[event.type] ?? state;
}

export function canTransition(state: BookingState, event: BookingEvent): boolean {
  return transition(state, event) !== state;
}

/** Human labels for the playback and screen readers. */
export const STATE_LABEL: Record<BookingState, string> = {
  SEATS_SELECTED: 'Seats selected',
  SEATS_HELD: 'Seats held',
  PAYMENT_INITIATED: 'Payment started',
  PAYMENT_AUTHORISED: 'Payment authorised',
  PAYMENT_SUCCESS: 'Payment successful',
  TICKET_ISSUED: 'Ticket issued',
  CONFIRMATION_SENT: 'Confirmation sent',
  HOLD_EXPIRED: 'Hold expired',
  RELEASED: 'Seats released',
};

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const memory = (): KeyValueStore => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
};

interface HoldFile {
  holds: SeatHold[];
  /** "stadiumId/eventId/seatId" keys booked in this demo session. */
  sold: string[];
}

/**
 * Seat holds for the demo session. One fan can hold one set of seats per event at a time; a seat
 * that is held or booked in this session cannot be picked again. Kept in sessionStorage so a reload
 * keeps the hold and its countdown, never shared with other browsers (no backend inventory).
 */
export class HoldRegistry {
  constructor(
    private readonly store: KeyValueStore = memory(),
    private readonly now: () => number = Date.now,
    private readonly key = 'blr-explorer-holds',
  ) {}

  private read(): HoldFile {
    try {
      const f = JSON.parse(this.store.getItem(this.key) ?? '') as HoldFile;
      if (Array.isArray(f.holds) && Array.isArray(f.sold)) return f;
    } catch {
      /* empty or corrupt: start again */
    }
    return { holds: [], sold: [] };
  }

  private write(f: HoldFile): void {
    try {
      this.store.setItem(this.key, JSON.stringify(f));
    } catch {
      /* storage full or blocked: the hold still works for this page */
    }
  }

  /** Drops expired holds and returns the live ones. */
  live(): SeatHold[] {
    const f = this.read();
    const t = this.now();
    const live = f.holds.filter((h) => h.expiresAt > t);
    if (live.length !== f.holds.length) this.write({ ...f, holds: live });
    return live;
  }

  holdFor(stadiumId: string, eventId: string): SeatHold | null {
    return this.live().find((h) => h.stadiumId === stadiumId && h.eventId === eventId) ?? null;
  }

  isSold(stadiumId: string, eventId: string, seatId: string): boolean {
    return this.read().sold.includes(`${stadiumId}/${eventId}/${seatId}`);
  }

  soldIn(stadiumId: string, eventId: string): Set<string> {
    const prefix = `${stadiumId}/${eventId}/`;
    return new Set(this.read().sold.filter((k) => k.startsWith(prefix)).map((k) => k.slice(prefix.length)));
  }

  /**
   * Holds the seats for HOLD_SECONDS, replacing this fan's earlier hold for the event. Refuses an
   * empty pick, too many seats, duplicates, and seats already booked in this session.
   */
  hold(stadiumId: string, eventId: string, seatIds: string[]): { ok: true; hold: SeatHold } | { ok: false; reason: string } {
    if (seatIds.length === 0) return { ok: false, reason: 'Pick at least one seat.' };
    if (seatIds.length > MAX_SEATS) return { ok: false, reason: `You can hold up to ${MAX_SEATS} seats at once.` };
    if (new Set(seatIds).size !== seatIds.length) return { ok: false, reason: 'The same seat was picked twice.' };
    const taken = seatIds.find((s) => this.isSold(stadiumId, eventId, s));
    if (taken) return { ok: false, reason: `Seat ${taken} has already been booked in this session.` };
    const t = this.now();
    const hold: SeatHold = {
      holdId: `HOLD-${t.toString(36).toUpperCase()}`,
      stadiumId,
      eventId,
      seatIds: [...seatIds],
      createdAt: t,
      expiresAt: t + HOLD_SECONDS * 1000,
    };
    const f = this.read();
    const others = f.holds.filter((h) => h.expiresAt > t && !(h.stadiumId === stadiumId && h.eventId === eventId));
    this.write({ ...f, holds: [...others, hold] });
    return { ok: true, hold };
  }

  release(holdId: string): void {
    const f = this.read();
    this.write({ ...f, holds: f.holds.filter((h) => h.holdId !== holdId) });
  }

  /** Turns a live hold into booked seats. Fails if the hold has run out. */
  commit(holdId: string): boolean {
    const f = this.read();
    const hold = f.holds.find((h) => h.holdId === holdId);
    if (!hold || hold.expiresAt <= this.now()) return false;
    const keys = hold.seatIds.map((s) => `${hold.stadiumId}/${hold.eventId}/${s}`);
    this.write({ holds: f.holds.filter((h) => h.holdId !== holdId), sold: [...new Set([...f.sold, ...keys])] });
    return true;
  }

  secondsLeft(hold: SeatHold): number {
    return Math.max(0, Math.ceil((hold.expiresAt - this.now()) / 1000));
  }
}

export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
