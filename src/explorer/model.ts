/**
 * Typed models for the City Explorer. Every real-world field that could be wrong carries its
 * own confidence and source, so the UI can say plainly what is verified and what is a demo.
 */

/**
 * - verified: checked against a primary or official source
 * - approximate: sourced, but a rounded or estimated value
 * - unverified: from one secondary source, or sources disagree
 * - synthetic-demo: made up for the prototype; not a claim about the real venue
 */
export type DataConfidence = 'verified' | 'approximate' | 'unverified' | 'synthetic-demo';

/** A value with where it came from. `value: null` means unavailable: show that, never a guess. */
export interface Sourced<T> {
  value: T | null;
  confidence: DataConfidence;
  /** Where the value came from, in words, or why it is missing. */
  source: string;
}

export type TransportMode = 'metro' | 'bus' | 'train' | 'auto-taxi' | 'car' | 'bike' | 'walking';

/** Live data needs a real feed; nothing in this prototype has one. */
export type LiveStatus = 'live' | 'estimated' | 'demo-data';

export interface City {
  id: string;
  name: string;
  state: string;
  country: string;
  /** Approximate centre, for "distance from me" and the map. */
  centre: { lat: number; lng: number };
  stadiumIds: string[];
}

export interface Stadium {
  id: string;
  /** Config name of the 3D model (data/venues/<modelId>/). */
  modelId: string;
  name: string;
  alternateName: string | null;
  city: string;
  state: string;
  country: string;
  sport: string;
  /** Sport key the 3D engine uses ('cricket', 'football', 'hockey'...). */
  sportKey: 'cricket' | 'football' | 'hockey';
  address: Sourced<string>;
  /** Other addresses listed by some sources. */
  alternateAddresses: string[];
  coordinates: Sourced<{ lat: number; lng: number }>;
  capacity: Sourced<number>;
  /** Shown when sources disagree, instead of picking one. */
  capacityNote: string | null;
  area: Sourced<string>;
  description: string;
  heroImage: string | null;
  modelUrl: string;
  /** Overall confidence of the record (the weakest important field). */
  dataConfidence: DataConfidence;
  /** ISO date, or null if never checked. */
  lastVerifiedAt: string | null;
  /** Short admin-facing summary of what still needs checking. */
  dataStatus: string;
  transportAnchor: Sourced<string>;
}

export interface Gate {
  gateId: string;
  displayName: string;
  side: 'N' | 'E' | 'S' | 'W' | 'unknown';
  accessibility: string;
  nearestTransportMode: TransportMode | null;
  walkingMinutes: number | null;
  status: 'open' | 'closed' | 'unknown';
  verificationStatus: DataConfidence;
  /** Position on the 3D model, model metres; null when not mapped. */
  position: { x: number; z: number } | null;
  note?: string;
}

export interface TransportOption {
  mode: TransportMode;
  label: string;
  nearestStop: Sourced<string>;
  walkingMinutes: Sourced<number>;
  route: string;
  mapsUrl: string;
  accessibility: string;
  status: LiveStatus;
}

export type FacilityCategory = 'washroom' | 'food-court' | 'first-aid' | 'accessible-entrance' | 'vip-chamber' | 'gate';

export interface Facility {
  id: string;
  category: FacilityCategory;
  name: string;
  level: string;
  accessibility: string;
  openingStatus: string;
  verificationStatus: DataConfidence;
  position: { x: number; y: number; z: number };
}

export type DietTag = 'vegetarian' | 'vegan' | 'halal' | 'jain' | 'gluten-friendly';
export type PriceBand = 1 | 2 | 3;

export interface FoodStall {
  id: string;
  name: string;
  cuisine: string;
  /** Cuisine families, used by the optional "familiar food" filter. Never tied to a person. */
  families: string[];
  diet: DietTag[];
  priceBand: PriceBand;
  location: string;
  position: { x: number; y: number; z: number };
  queueMinutes: number;
  queueStatus: LiveStatus;
  verificationStatus: DataConfidence;
  localSpecialty: boolean;
}

export interface Event {
  id: string;
  stadiumId: string;
  title: string;
  sport: string;
  /** ISO date-time with offset. */
  startsAt: string;
  isSynthetic: boolean;
  sellingFast: boolean;
}

export interface SeatSection {
  id: string;
  index: number;
  tier: string;
  stand: string;
  zone: string;
  seatCount: number;
  available: number;
  priceRange: [number, number];
}

export type SeatStatus = 'available' | 'held' | 'sold' | 'selected';

export interface Seat {
  /** e.g. "S-214-R12-N07" */
  id: string;
  sectionId: string;
  row: string;
  number: number;
  price: number;
  status: SeatStatus;
  vip: boolean;
  /** Demo rule; not a real accessible-seating plan. */
  accessible: boolean;
  /** Under roof or tier overhang, from the demo geometry. */
  shaded: boolean;
  distanceToPitch: number;
  /** Elevation angle down to the centre of the field, degrees. */
  viewingAngle: number;
  obstructed: boolean;
  /** Higher is better: view quality per rupee. */
  valueScore: number;
}

export interface SeatHold {
  holdId: string;
  stadiumId: string;
  eventId: string;
  seatIds: string[];
  /** epoch ms */
  createdAt: number;
  expiresAt: number;
}

export type BookingState =
  | 'SEATS_SELECTED'
  | 'SEATS_HELD'
  | 'PAYMENT_INITIATED'
  | 'PAYMENT_AUTHORISED'
  | 'PAYMENT_SUCCESS'
  | 'TICKET_ISSUED'
  | 'CONFIRMATION_SENT'
  | 'HOLD_EXPIRED'
  | 'RELEASED';

export interface PriceBreakdown {
  currency: string;
  lines: Array<{ seatId: string; label: string; price: number }>;
  subtotal: number;
  convenienceFee: number;
  tax: number;
  discount: number;
  total: number;
  /** Plain-language notes on the demo rates. */
  notes: string[];
}

export interface Booking {
  bookingId: string;
  userEmail: string;
  stadiumId: string;
  eventId: string;
  seatIds: string[];
  seatCategory: string;
  state: BookingState;
  price: PriceBreakdown;
  gate: string;
  createdAt: number;
  isSynthetic: true;
}

export interface Transaction {
  transactionId: string;
  city: string;
  stadium: string;
  event: string;
  user: string;
  seats: string[];
  seatCategory: string;
  currency: string;
  ticketPrice: number;
  quantity: number;
  subtotal: number;
  convenienceFee: number;
  tax: number;
  discount: number;
  total: number;
  holdExpiresInSeconds: number;
  paymentMethod: string;
  status: BookingState;
  isSynthetic: true;
}

export interface User {
  id: string;
  email: string;
  name: string;
  isDemo: boolean;
}
