import type { StadiumConfig } from '../../data/types';
import { stadiumConfig } from '../stadiumConfig.ts';

/**
 * A Formula 1 main grandstand (not a real circuit): one long covered stand on the start/finish
 * straight, facing the pit wall and the garages. The "pitch" is the strip between the stand and
 * the pit building: the track, the pit wall and the pit lane. Run it with STADIUM_CONFIG=f1.
 */
export const f1Grandstand: StadiumConfig = {
  ...stadiumConfig,
  name: 'Grand Prix Circuit',
  sport: 'f1',
  pitch: { length: 300, width: 30, runoffSide: 8, runoffEnd: 6 },
  bowl: { ...stadiumConfig.bowl, cornerRadius: 10, sightlines: 'stand', sectionsPerZone: { sideline: 12, end: 1, corner: 1 } },
  tiers: [
    { id: 1, name: 'Lower', firstSection: 101, rows: 26, rowDepth: 0.8, rakeDeg: 22, cValue: 90, setback: 0, lift: 1.6, parapet: 0.6, vomitories: { row: 10 } },
    { id: 2, name: 'Upper', firstSection: 201, rows: 18, rowDepth: 0.85, rakeDeg: 32, cValue: 90, setback: 1.6, lift: 1.9, parapet: 0.7 },
  ],
  roof: { enabled: true, clearance: 6, cantilever: 22, slopeDeg: 4, thickness: 0.6 },
  stands: { N: null, E: null, W: null, NE: null, NW: null, SE: null, SW: null },
  details: { dugouts: null, playersTunnel: false, scoreboards: [] },
  // No paved apron: it would run round the whole bowl outline, over the track and the pit lane.
  exterior: { apron: 0 },
  // Fans in their teams' colours.
  crowd: { home: ['#dc0000', '#ff8700', '#00d2be', '#1e41ff', '#006f62', '#f2f2f2', '#dc0000'] },
};
