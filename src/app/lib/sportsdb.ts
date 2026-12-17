import { fetchJson } from './fetchJson';

/**
 * Real fixtures and results from TheSportsDB (https://www.thesportsdb.com). Without a key we use
 * their free public test key, which covers schedules, results and team/player lookups. Real-time
 * live scores need a premium key: set VITE_SPORTSDB_KEY (and the site switches to the v2 livescore
 * endpoint). Nothing here is ever simulated: if a request fails we say so and show when data was
 * last fetched.
 */
const KEY: string = import.meta.env.VITE_SPORTSDB_KEY || '123';
const PREMIUM = Boolean(import.meta.env.VITE_SPORTSDB_KEY);
const V1 = `https://www.thesportsdb.com/api/v1/json/${KEY}`;

export type MatchStatus = 'live' | 'upcoming' | 'completed' | 'postponed';

export interface Match {
  id: string;
  title: string;
  sport: string;
  league: string;
  leagueBadge?: string;
  season?: string;
  round?: string;
  home: string;
  away: string;
  homeId?: string;
  awayId?: string;
  homeBadge?: string;
  awayBadge?: string;
  homeScore: number | null;
  awayScore: number | null;
  venue: string;
  country: string;
  /** UTC instant. */
  start: Date | null;
  status: MatchStatus;
  statusText: string;
  progress?: string;
  video?: string;
  thumb?: string;
  poster?: string;
  spectators?: number;
  description?: string;
}

interface RawEvent {
  idEvent: string;
  strEvent: string;
  strSport: string;
  strLeague: string;
  strLeagueBadge?: string | null;
  strSeason?: string | null;
  intRound?: string | null;
  strHomeTeam: string | null;
  strAwayTeam: string | null;
  idHomeTeam?: string | null;
  idAwayTeam?: string | null;
  strHomeTeamBadge?: string | null;
  strAwayTeamBadge?: string | null;
  intHomeScore: string | null;
  intAwayScore: string | null;
  strVenue: string | null;
  strCountry: string | null;
  strTimestamp?: string | null;
  dateEvent?: string | null;
  strTime?: string | null;
  strStatus?: string | null;
  strProgress?: string | null;
  strVideo?: string | null;
  strThumb?: string | null;
  strPoster?: string | null;
  intSpectators?: string | null;
  strDescriptionEN?: string | null;
  strPostponed?: string | null;
}

const LIVE = /^(1H|2H|HT|ET|BT|P|LIVE|IN PROGRESS|Q[1-4]|OT|INT|IN|BREAK|\d+'?)$/i;
const DONE = /^(FT|AET|PEN|AP|AOT|MATCH FINISHED|FINISHED|ENDED|AWARDED|FINAL)$/i;
const OFF = /^(PST|CANC|ABD|POSTPONED|CANCELLED|SUSP|INTR)$/i;

function toDate(e: RawEvent): Date | null {
  const ts = e.strTimestamp || (e.dateEvent ? `${e.dateEvent}T${e.strTime || '00:00:00'}` : '');
  if (!ts) return null;
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(ts) ? ts : `${ts}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

const num = (v: string | null | undefined): number | null => (v == null || v === '' ? null : Number(v));

export function normalise(e: RawEvent): Match {
  const raw = (e.strStatus ?? '').trim();
  const start = toDate(e);
  const homeScore = num(e.intHomeScore);
  const awayScore = num(e.intAwayScore);
  let status: MatchStatus;
  if (e.strPostponed === 'yes' || OFF.test(raw)) status = 'postponed';
  else if (LIVE.test(raw)) status = 'live';
  else if (DONE.test(raw)) status = 'completed';
  else if (homeScore != null && start && start.getTime() < Date.now()) status = 'completed';
  else status = 'upcoming';
  return {
    id: e.idEvent,
    title: e.strEvent,
    sport: e.strSport,
    league: e.strLeague,
    leagueBadge: e.strLeagueBadge || undefined,
    season: e.strSeason || undefined,
    round: e.intRound && e.intRound !== '0' ? e.intRound : undefined,
    home: e.strHomeTeam || e.strEvent,
    away: e.strAwayTeam || '',
    homeId: e.idHomeTeam || undefined,
    awayId: e.idAwayTeam || undefined,
    homeBadge: e.strHomeTeamBadge || undefined,
    awayBadge: e.strAwayTeamBadge || undefined,
    homeScore,
    awayScore,
    venue: e.strVenue || '',
    country: e.strCountry || '',
    start,
    status,
    statusText: raw || (status === 'upcoming' ? 'Scheduled' : status),
    progress: e.strProgress || undefined,
    video: e.strVideo || undefined,
    thumb: e.strThumb || undefined,
    poster: e.strPoster || undefined,
    spectators: num(e.intSpectators) ?? undefined,
    description: e.strDescriptionEN || undefined,
  };
}

export interface Fetched<T> {
  data: T;
  fetchedAt: Date;
  source: string;
}

const wrap = <T>(data: T): Fetched<T> => ({ data, fetchedAt: new Date(), source: 'TheSportsDB' });

/** All events on a UTC date for one sport (TheSportsDB sport name, e.g. "Soccer"). */
export async function eventsOnDay(date: string, sport: string): Promise<Fetched<Match[]>> {
  const r = await fetchJson<{ events: RawEvent[] | null }>(
    `${V1}/eventsday.php?d=${date}&s=${encodeURIComponent(sport)}`,
    { ttlMs: 5 * 60_000 },
  );
  return wrap((r.events ?? []).map(normalise));
}

/** Real-time scores (premium key only). Returns null when no premium key is configured. */
export async function liveScores(sport: string): Promise<Fetched<Match[]> | null> {
  if (!PREMIUM) return null;
  const r = await fetchJson<{ livescore: RawEvent[] | null }>(
    `https://www.thesportsdb.com/api/v2/json/livescore/${encodeURIComponent(sport)}`,
    { ttlMs: 30_000, init: { headers: { 'X-API-KEY': KEY } } },
  );
  return wrap((r.livescore ?? []).map((e) => ({ ...normalise(e), status: 'live' as const })));
}

export const hasLiveScores = PREMIUM;

export async function lookupEvent(id: string): Promise<Match | null> {
  const r = await fetchJson<{ events: RawEvent[] | null }>(`${V1}/lookupevent.php?id=${encodeURIComponent(id)}`, { ttlMs: 60_000 });
  return r.events?.[0] ? normalise(r.events[0]) : null;
}

export interface Team {
  id: string;
  name: string;
  sport: string;
  league?: string;
  badge?: string;
  stadium?: string;
  country?: string;
  description?: string;
  website?: string;
  formed?: string;
}

interface RawTeam {
  idTeam: string;
  strTeam: string;
  strSport: string;
  strLeague?: string;
  strBadge?: string;
  strStadium?: string;
  strCountry?: string;
  strDescriptionEN?: string;
  strWebsite?: string;
  intFormedYear?: string;
}

const toTeam = (t: RawTeam): Team => ({
  id: t.idTeam,
  name: t.strTeam,
  sport: t.strSport,
  league: t.strLeague,
  badge: t.strBadge,
  stadium: t.strStadium,
  country: t.strCountry,
  description: t.strDescriptionEN,
  website: t.strWebsite,
  formed: t.intFormedYear,
});

export async function findTeam(name: string): Promise<Team | null> {
  const r = await fetchJson<{ teams: RawTeam[] | null }>(`${V1}/searchteams.php?t=${encodeURIComponent(name)}`, { ttlMs: 24 * 3600_000 });
  const teams = r.teams ?? [];
  const exact = teams.find((t) => t.strTeam.toLowerCase() === name.toLowerCase());
  const t = exact ?? teams[0];
  return t ? toTeam(t) : null;
}

export async function lookupTeam(id: string): Promise<Team | null> {
  const r = await fetchJson<{ teams: RawTeam[] | null }>(`${V1}/lookupteam.php?id=${encodeURIComponent(id)}`, { ttlMs: 24 * 3600_000 });
  return r.teams?.[0] ? toTeam(r.teams[0]) : null;
}

export async function nextEvents(teamId: string): Promise<Match[]> {
  const r = await fetchJson<{ events: RawEvent[] | null }>(`${V1}/eventsnext.php?id=${teamId}`, { ttlMs: 30 * 60_000 });
  return (r.events ?? []).map(normalise);
}

export async function lastEvents(teamId: string): Promise<Match[]> {
  const r = await fetchJson<{ results: RawEvent[] | null }>(`${V1}/eventslast.php?id=${teamId}`, { ttlMs: 30 * 60_000 });
  return (r.results ?? []).map(normalise);
}

/** Next and last fixtures for a list of tenant teams, de-duplicated and sorted. */
export async function teamFixtures(teamNames: string[]): Promise<Fetched<{ upcoming: Match[]; recent: Match[]; teams: Team[] }>> {
  const teams = (await Promise.all(teamNames.map((n) => findTeam(n).catch(() => null)))).filter((t): t is Team => !!t);
  const [nexts, lasts] = await Promise.all([
    Promise.all(teams.map((t) => nextEvents(t.id).catch(() => []))),
    Promise.all(teams.map((t) => lastEvents(t.id).catch(() => []))),
  ]);
  const uniq = (ms: Match[]) => [...new Map(ms.map((m) => [m.id, m])).values()];
  const t = (m: Match) => m.start?.getTime() ?? 0;
  return wrap({
    upcoming: uniq(nexts.flat()).sort((a, b) => t(a) - t(b)),
    recent: uniq(lasts.flat()).sort((a, b) => t(b) - t(a)),
    teams,
  });
}

export interface PlayerInfo {
  team?: string;
  nationality?: string;
  position?: string;
  born?: string;
  status?: string;
}

export async function findPlayer(name: string): Promise<PlayerInfo | null> {
  const r = await fetchJson<{ player: Array<Record<string, string | null>> | null }>(
    `${V1}/searchplayers.php?p=${encodeURIComponent(name)}`,
    { ttlMs: 24 * 3600_000 },
  );
  const p = r.player?.[0];
  if (!p) return null;
  return {
    team: p.strTeam && p.strTeam !== '_Retired Soccer' ? p.strTeam : undefined,
    nationality: p.strNationality ?? undefined,
    position: p.strPosition ?? undefined,
    born: p.dateBorn ?? undefined,
    status: p.strStatus ?? undefined,
  };
}

/** Today's date (UTC) as YYYY-MM-DD, offset by `days`. */
export function utcDate(days = 0): string {
  const d = new Date(Date.now() + days * 86_400_000);
  return d.toISOString().slice(0, 10);
}
