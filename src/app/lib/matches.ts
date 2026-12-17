import { SPORTS } from '../data/sports';
import { STADIUMS } from '../data/stadiums';
import { eventsOnDay, liveScores, teamFixtures, type Fetched, type Match } from './sportsdb';

/** Today's and tomorrow's fixtures across the sports TheSportsDB covers, plus real-time scores with a premium key. */
export async function matchesAround(sportNames = ['Soccer', 'Basketball', 'Cricket', 'Ice Hockey', 'Rugby'], days = [0, 1]): Promise<Fetched<Match[]>> {
  const dates = days.map((d) => new Date(Date.now() + d * 86_400_000).toISOString().slice(0, 10));
  const jobs = sportNames.flatMap((s) => dates.map((d) => eventsOnDay(d, s).catch(() => null)));
  const live = await Promise.all(sportNames.map((s) => liveScores(s).catch(() => null)));
  const results = (await Promise.all(jobs)).filter((r): r is Fetched<Match[]> => !!r);
  if (!results.length && !live.some(Boolean)) throw new Error('The sports data service did not respond');
  const all = new Map<string, Match>();
  for (const r of results) for (const m of r.data) all.set(m.id, m);
  for (const r of live) if (r) for (const m of r.data) all.set(m.id, m); // live data wins
  const t = (m: Match) => m.start?.getTime() ?? 0;
  return { data: [...all.values()].sort((a, b) => t(a) - t(b)), fetchedAt: new Date(), source: 'TheSportsDB' };
}

/** Next fixtures at our featured stadiums (via their tenant teams). */
export async function fixturesAtFeatured(): Promise<Fetched<Array<{ stadiumId: string; match: Match }>>> {
  const venues = STADIUMS.filter((s) => s.featured && s.teams?.length);
  const per = await Promise.all(
    venues.map(async (s) => {
      const f = await teamFixtures(s.teams!).catch(() => null);
      return (f?.data.upcoming ?? []).slice(0, 2).map((match) => ({ stadiumId: s.id, match }));
    }),
  );
  return { data: per.flat().sort((a, b) => (a.match.start?.getTime() ?? 0) - (b.match.start?.getTime() ?? 0)), fetchedAt: new Date(), source: 'TheSportsDB' };
}

/** Our stadium for a TheSportsDB venue name, when we list it. */
export function stadiumForVenue(venue: string): string | undefined {
  const v = venue.toLowerCase().replace(/^spotify\s+/, '');
  if (!v) return undefined;
  return STADIUMS.find((s) => {
    const n = s.name.toLowerCase().replace(/^spotify\s+/, '');
    return n === v || v.includes(n) || n.includes(v) || s.wiki.toLowerCase() === v;
  })?.id;
}

export const SPORTSDB_SPORTS = [...new Set(SPORTS.map((s) => s.sportsDb).filter((s): s is string => !!s))];
