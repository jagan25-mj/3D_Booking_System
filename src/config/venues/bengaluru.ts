import type { StadiumConfig, TicketingConfig } from '../../data/types';
import { cricketGround } from '../sports/cricket.ts';
import { stadiumConfig } from '../stadiumConfig.ts';

/**
 * Bengaluru venues for the City Explorer.
 *
 * DEMO GEOMETRY — NOT VERIFIED. These configs give each venue a plausible bowl for its sport so
 * the seat picker, seat view and checkout work, but no dimension, stand, block name, rake, roof,
 * gate or facility here is surveyed from the real building. Seat counts are chosen to land near
 * the sourced capacity where there is one; they are not a capacity claim. Real names, addresses
 * and capacities live in src/explorer/data/bengaluru.ts with their sources and confidence.
 */

/** INR mock pricing: Premium at about ₹1,500, prices in steps of ₹50. */
const INR: TicketingConfig = { currency: 'INR', priceScale: 10.35, step: 50 };

/** Cricket bowl sized towards the sourced 40,000 capacity. */
export const blrChinnaswamy: StadiumConfig = {
  ...cricketGround,
  name: 'M. Chinnaswamy Stadium',
  ticketing: INR,
  tiers: [
    { id: 1, name: 'Lower', firstSection: 101, rows: 21, rowDepth: 0.8, rakeDeg: 18, cValue: 90, setback: 0, lift: 1.2, parapet: 0.5, vomitories: { row: 9 } },
    { id: 2, name: 'Upper', firstSection: 201, rows: 14, rowDepth: 0.85, rakeDeg: 30, cValue: 90, setback: 1.6, lift: 1.9, parapet: 0.7 },
  ],
  crowd: { home: ['#c8102e', '#c8102e', '#111111/#c8102e', '#d4af37'], away: ['#1d4ed8'], awaySections: ['118', '119'] },
};

/** Multi-purpose bowl; the running track is not modelled (plain run-off instead). */
export const blrKanteerava: StadiumConfig = {
  ...stadiumConfig,
  name: 'Sree Kanteerava Stadium',
  ticketing: INR,
  pitch: { length: 105, width: 68, runoffSide: 16, runoffEnd: 20 },
  bowl: { ...stadiumConfig.bowl, cornerRadius: 36, sectionsPerZone: { sideline: 6, end: 3, corner: 3 } },
  tiers: [
    { id: 1, name: 'Lower', firstSection: 101, rows: 18, rowDepth: 0.8, rakeDeg: 16, cValue: 60, setback: 0, lift: 1.0, parapet: 0.5, vomitories: { row: 6 } },
    { id: 2, name: 'Upper', firstSection: 201, rows: 9, rowDepth: 0.85, rakeDeg: 26, cValue: 60, setback: 1.6, lift: 1.6, parapet: 0.7 },
  ],
  roof: { enabled: false, clearance: 6, cantilever: 0, slopeDeg: 0, thickness: 0.6 },
  stands: {
    N: { roof: { enabled: true, clearance: 6, cantilever: 14, slopeDeg: 4, thickness: 0.6 } },
  },
  details: { dugouts: 'N', scoreboards: [{ stand: 'E' }] },
  crowd: { home: ['#1d4ed8', '#1d4ed8', '#f2f2f2'], away: ['#f97316'], awaySections: ['121', '122'] },
};

/** Compact single-tier football ground. Capacity is disputed at source, so this is no claim either way. */
export const blrFootballStadium: StadiumConfig = {
  ...stadiumConfig,
  name: 'Bangalore Football Stadium',
  ticketing: INR,
  pitch: { length: 105, width: 68, runoffSide: 7, runoffEnd: 8 },
  bowl: { ...stadiumConfig.bowl, cornerRadius: 12, corners: 'square', sectionsPerZone: { sideline: 4, end: 2, corner: 2 } },
  tiers: [{ id: 1, name: 'Stand', firstSection: 101, rows: 12, rowDepth: 0.8, rakeDeg: 22, cValue: 90, setback: 0, lift: 1.0, parapet: 0.5 }],
  roof: { enabled: false, clearance: 6, cantilever: 0, slopeDeg: 0, thickness: 0.6 },
  stands: {
    N: { roof: { enabled: true, clearance: 5, cantilever: 12, slopeDeg: 4, thickness: 0.5 } },
  },
  details: { dugouts: 'N', scoreboards: [] },
  crowd: { home: ['#1d4ed8', '#f2f2f2'], away: ['#dc2626'], awaySections: ['112'] },
};

/** Small hockey ground sized towards the sourced 7,000 capacity. */
export const blrHockeyStadium: StadiumConfig = {
  ...stadiumConfig,
  name: 'Bangalore Hockey Stadium',
  sport: 'hockey',
  ticketing: INR,
  pitch: { length: 91.4, width: 55, runoffSide: 6, runoffEnd: 7 },
  bowl: { ...stadiumConfig.bowl, cornerRadius: 10, corners: 'square', sectionsPerZone: { sideline: 4, end: 2, corner: 2 } },
  tiers: [{ id: 1, name: 'Stand', firstSection: 101, rows: 10, rowDepth: 0.8, rakeDeg: 22, cValue: 90, setback: 0, lift: 0.8, parapet: 0.5 }],
  roof: { enabled: false, clearance: 6, cantilever: 0, slopeDeg: 0, thickness: 0.6 },
  stands: {
    N: { roof: { enabled: true, clearance: 5, cantilever: 10, slopeDeg: 4, thickness: 0.5 } },
  },
  details: { dugouts: 'N', playersTunnel: false, scoreboards: [] },
  crowd: { home: ['#0f766e', '#f2f2f2'], away: ['#f59e0b'], awaySections: ['112'] },
};
