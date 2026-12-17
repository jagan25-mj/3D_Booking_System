import { describe, expect, it } from 'vitest';
import { STADIUMS } from '../src/app/data/stadiums';
import { SPORTS } from '../src/app/data/sports';
import { PLAYERS } from '../src/app/data/players';
import { stadiumConfigs } from '../src/config/index';
import { haversineKm } from '../src/app/lib/geo';
import { engineUrl } from '../src/app/lib/links';
import { normalise } from '../src/app/lib/sportsdb';

const raw = {
  idEvent: '1',
  strEvent: 'A vs B',
  strSport: 'Soccer',
  strLeague: 'L',
  strHomeTeam: 'A',
  strAwayTeam: 'B',
  intHomeScore: null,
  intAwayScore: null,
  strVenue: 'V',
  strCountry: 'X',
  strTimestamp: '2026-12-17T12:00:00',
};

describe('stadium catalogue', () => {
  it('has unique ids, valid coordinates and known sports', () => {
    expect(new Set(STADIUMS.map((s) => s.id)).size).toBe(STADIUMS.length);
    const sports = new Set(SPORTS.map((s) => s.id));
    for (const s of STADIUMS) {
      expect(Math.abs(s.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(s.lng)).toBeLessThanOrEqual(180);
      for (const sp of s.sports) expect(sports.has(sp)).toBe(true);
    }
  });

  it('covers every sport with at least one venue', () => {
    for (const sp of SPORTS) expect(STADIUMS.some((s) => s.sports.includes(sp.id))).toBe(true);
  });

  it('links every stadium to a 3D venue that exists', () => {
    for (const s of STADIUMS) {
      const venue = new URL(engineUrl(s), 'http://x').searchParams.get('venue')!;
      expect(stadiumConfigs[venue]).toBeDefined();
    }
  });

  it('links players only to listed stadiums', () => {
    for (const p of PLAYERS) for (const id of p.stadiums) expect(STADIUMS.some((s) => s.id === id)).toBe(true);
  });
});

describe('match status from TheSportsDB', () => {
  it('reads timestamps as UTC', () => {
    expect(normalise(raw).start?.toISOString()).toBe('2026-12-17T12:00:00.000Z');
  });
  it('maps statuses without inventing scores', () => {
    expect(normalise({ ...raw, strStatus: 'NS' }).status).toBe('upcoming');
    expect(normalise({ ...raw, strStatus: '2H', intHomeScore: '1', intAwayScore: '0' }).status).toBe('live');
    expect(normalise({ ...raw, strStatus: 'FT', intHomeScore: '2', intAwayScore: '2' })).toMatchObject({ status: 'completed', homeScore: 2, awayScore: 2 });
    expect(normalise({ ...raw, strStatus: 'PST' }).status).toBe('postponed');
    expect(normalise({ ...raw, strStatus: 'NS' }).homeScore).toBeNull();
  });
});

describe('distance', () => {
  it('Wembley to the MCG is about 16,900 km', () => {
    const w = STADIUMS.find((s) => s.id === 'wembley-stadium')!;
    const m = STADIUMS.find((s) => s.id === 'melbourne-cricket-ground')!;
    expect(haversineKm(w, m)).toBeGreaterThan(16_800);
    expect(haversineKm(w, m)).toBeLessThan(17_000);
  });
});

describe('effects', () => {
  it('never return a value from a one-line effect (scrollTo now returns a Promise and crashed the site)', () => {
    const files = import.meta.glob('../src/app/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    expect(Object.keys(files).length).toBeGreaterThan(20);
    const bad = Object.entries(files).filter(([, src]) => /useEffect\(\(\) => [^{\s]/.test(src)).map(([f]) => f);
    expect(bad).toEqual([]);
  });
});
