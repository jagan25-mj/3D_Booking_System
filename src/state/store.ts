import type { SeatAim } from '../camera/cameraController';
import type { SeatRef } from '../data/loadData';
import type { FoodOrder } from '../data/food';
import type { Order } from '../data/orders';
import type { TicketFilters } from '../data/tickets';

export type Mode = 'orbit' | 'section' | 'seat';
export type Quality = 'low' | 'high';
export type TimeOfDay = 'day' | 'evening';

export interface AppState {
  mode: Mode;
  /** Section index the camera is zoomed on (section and seat modes). */
  focusedSection: number | null;
  hoveredSection: number | null;
  hoveredSeat: SeatRef | null;
  /** Seat currently being previewed. */
  selectedSeat: SeatRef | null;
  /** Seat the user confirmed with "Select seat". */
  chosenSeat: SeatRef | null;
  /** VIP box (index into the boxes) the user booked instead of a seat. */
  chosenBox: number | null;
  /** When the hold on the chosen seat or box runs out (performance.now() time), if one is held. */
  holdUntil: number | null;
  checkoutOpen: boolean;
  /** Bookings paid for in this session, oldest first. */
  orders: Order[];
  /** Food ordered to the seats of those bookings, oldest first. */
  food: FoodOrder[];
  /** The booking (index into orders) the food menu is open for, or null when it is closed. */
  foodFor: number | null;
  /** Gates, exits, washrooms and car parks marked in the 3D view. */
  showFacilities: boolean;
  filters: TicketFilters;
  showLabels: boolean;
  /** Short transient message for the overlay (e.g. "No free seat that way"). */
  notice: { text: string; at: number } | null;
  quality: Quality;
  timeOfDay: TimeOfDay;
  fov: number;
  /** What the seat view looks at when it arrives or is recentred. */
  aim: SeatAim;
}

export type Listener<T> = (state: T, prev: T) => void;

export interface Store<T> {
  get(): T;
  set(patch: Partial<T>): void;
  subscribe(listener: Listener<T>): () => void;
}

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<Listener<T>>();
  return {
    get: () => state,
    set(patch) {
      const keys = Object.keys(patch) as Array<keyof T>;
      if (keys.every((k) => Object.is(state[k], patch[k]))) return;
      const prev = state;
      state = { ...state, ...patch };
      listeners.forEach((l) => l(state, prev));
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const sameSeat = (a: SeatRef | null, b: SeatRef | null) =>
  a === b || (!!a && !!b && a.section === b.section && a.row === b.row && a.seat === b.seat);

export const initialState: AppState = {
  mode: 'orbit',
  focusedSection: null,
  hoveredSection: null,
  hoveredSeat: null,
  selectedSeat: null,
  chosenSeat: null,
  chosenBox: null,
  holdUntil: null,
  checkoutOpen: false,
  orders: [],
  food: [],
  foodFor: null,
  showFacilities: true,
  filters: { categories: { A: true, B: true, C: true, D: true }, minPrice: 0, maxPrice: Infinity },
  showLabels: true,
  notice: null,
  quality: 'high',
  timeOfDay: 'day',
  fov: 70,
  aim: 'near',
};

export type AppStore = Store<AppState>;
