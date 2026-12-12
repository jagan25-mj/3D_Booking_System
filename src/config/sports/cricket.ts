import type { StadiumConfig } from '../../data/types';
import { stadiumConfig } from '../stadiumConfig.ts';

/**
 * A cricket ground (not a real venue): a near-oval bowl round a field about 160 x 140 m.
 * The "pitch" here is the rectangle the stands are laid out round; the grass and the boundary
 * rope fill the whole oval inside the front row. Run it with STADIUM_CONFIG=cricket.
 */
export const cricketGround: StadiumConfig = {
  ...stadiumConfig,
  name: 'Cricket Ground',
  sport: 'cricket',
  pitch: { length: 110, width: 90, runoffSide: 25, runoffEnd: 25 },
  bowl: { ...stadiumConfig.bowl, cornerRadius: 50, sectionsPerZone: { sideline: 4, end: 3, corner: 5 } },
  tiers: [
    { id: 1, name: 'Lower', firstSection: 101, rows: 22, rowDepth: 0.8, rakeDeg: 18, cValue: 90, setback: 0, lift: 1.2, parapet: 0.5, vomitories: { row: 9 } },
    { id: 2, name: 'Upper', firstSection: 201, rows: 16, rowDepth: 0.85, rakeDeg: 30, cValue: 90, setback: 1.6, lift: 1.9, parapet: 0.7 },
  ],
  roof: { enabled: true, clearance: 6, cantilever: 16, slopeDeg: 4, thickness: 0.6 },
  details: { dugouts: null, playersTunnel: false },
  crowd: { home: ['#1e3a8a', '#1e3a8a', '#facc15', '#f2f2f2'], away: ['#047857'], awaySections: ['118', '119', '120'] },
};
