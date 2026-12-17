import { loadStadium, type SeatRef, type Stadium as Model } from '../data/loadData';
import { parseSeatId } from '../data/seatId';
import { loadTickets, type Tickets } from '../data/tickets';
import { useSportLabels } from '../ui/labels';
import { wordsFor } from '../data/sport';
import { authProvider, type AuthProvider } from './auth/provider';
import { HoldRegistry } from './booking';
import { bengaluru, events, stadiums } from './data/bengaluru';
import type { Booking, City, Stadium, User } from './model';
import { buildLayout, type VenueLayout } from './venueLayout';

/** Cities the explorer knows. Add a city's seed module here to scale beyond Bengaluru. */
export const cities: City[] = [bengaluru];

export const stadiumById = (id: string) => stadiums.find((s) => s.id === id) ?? null;
export const eventsFor = (stadiumId: string) => events.filter((e) => e.stadiumId === stadiumId);

export interface LoadedVenue {
  venue: Stadium;
  model: Model;
  tickets: Tickets;
  layout: VenueLayout;
  /** Seat ref from a seat ID like "S-214-R12-N07". */
  ref(id: string): SeatRef | null;
}

const venueCache = new Map<string, Promise<LoadedVenue>>();

/** Loads the demo seat model and tickets for a venue (no WebGL needed). */
export function loadVenue(venue: Stadium): Promise<LoadedVenue> {
  let p = venueCache.get(venue.id);
  if (!p) {
    p = (async () => {
      const model = await loadStadium(venue.modelId);
      useSportLabels(wordsFor(model.data));
      const tickets = await loadTickets(model, venue.modelId);
      const layout = buildLayout(venue, model, tickets);
      return {
        venue,
        model,
        tickets,
        layout,
        ref(id: string) {
          const p = parseSeatId(id);
          return p ? model.refFromNumbers(p.section, p.row, p.seat) : null;
        },
      };
    })();
    p.catch(() => venueCache.delete(venue.id));
    venueCache.set(venue.id, p);
  }
  return p;
}

const sessionStore = (() => {
  try {
    return sessionStorage;
  } catch {
    return undefined;
  }
})();
export const holds = new HoldRegistry(sessionStore);

/* ---------- auth state ---------- */

export const session: { user: User | null; provider: AuthProvider | null; ready: Promise<void> } = {
  user: null,
  provider: null,
  ready: Promise.resolve(),
};
session.ready = (async () => {
  session.provider = await authProvider();
  session.user = await session.provider.me();
})();

const listeners = new Set<() => void>();
export function onSessionChange(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}
export function setUser(u: User | null): void {
  session.user = u;
  listeners.forEach((f) => f());
}

/* ---------- bookings (demo: kept in this browser) ---------- */

const BOOKINGS = 'blr-explorer-bookings';
export function bookingsFor(email: string): Booking[] {
  try {
    return (JSON.parse(localStorage.getItem(BOOKINGS) ?? '[]') as Booking[]).filter((b) => b.userEmail === email);
  } catch {
    return [];
  }
}
export function saveBooking(b: Booking): void {
  try {
    const all = JSON.parse(localStorage.getItem(BOOKINGS) ?? '[]') as Booking[];
    localStorage.setItem(BOOKINGS, JSON.stringify([...all.filter((x) => x.bookingId !== b.bookingId), b]));
  } catch {
    /* storage blocked: the booking still shows for this page */
  }
}

/* ---------- seat selection in progress (per venue + event) ---------- */

const PICKS = 'blr-explorer-picks';
export function getPicks(stadiumId: string, eventId: string): string[] {
  try {
    const all = JSON.parse(sessionStore?.getItem(PICKS) ?? '{}') as Record<string, string[]>;
    return all[`${stadiumId}/${eventId}`] ?? [];
  } catch {
    return [];
  }
}
export function setPicks(stadiumId: string, eventId: string, ids: string[]): void {
  try {
    const all = JSON.parse(sessionStore?.getItem(PICKS) ?? '{}') as Record<string, string[]>;
    all[`${stadiumId}/${eventId}`] = ids;
    sessionStore?.setItem(PICKS, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}
