import type { StadiumConfig } from '../../data/types';
import { stadiumConfig } from '../stadiumConfig.ts';

/**
 * An indoor basketball arena (not a real venue): two steep tiers close round a 28 x 15 m
 * court, courtside seats 4 m from the sideline. Run it with STADIUM_CONFIG=basketball.
 */
export const basketballArena: StadiumConfig = {
  ...stadiumConfig,
  name: 'Basketball Arena',
  sport: 'basketball',
  pitch: { length: 28, width: 15, runoffSide: 4, runoffEnd: 5 },
  bowl: { ...stadiumConfig.bowl, cornerRadius: 9, sectionsPerZone: { sideline: 4, end: 1, corner: 2 } },
  tiers: [
    { id: 1, name: 'Lower', firstSection: 101, rows: 20, rowDepth: 0.8, rakeDeg: 22, cValue: 90, setback: 0, lift: 0.6, parapet: 0.6, vomitories: { row: 10 } },
    { id: 2, name: 'Upper', firstSection: 201, rows: 18, rowDepth: 0.85, rakeDeg: 34, cValue: 90, setback: 1.2, lift: 1.4, parapet: 0.7 },
  ],
  roof: { enabled: true, clearance: 5, cantilever: 12, slopeDeg: 2, thickness: 0.8 },
  details: { dugouts: null, playersTunnel: false, scoreboards: [] },
  crowd: { home: ['#552583', '#fdb927', '#552583', '#f2f2f2'], away: ['#007a33'], awaySections: ['105', '106'] },
};
