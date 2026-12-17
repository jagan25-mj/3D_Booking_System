/**
 * Which venue to show. `?venue=<name>` picks one of the configs the data plugin built (see
 * data/venues.json); without it the app loads data/stadium.json, the venue the dev server or
 * build was started with.
 */

export interface VenueInfo {
  id: string;
  name: string;
  sport: string;
}

export interface VenueList {
  /** The venue behind data/stadium.json. */
  current: string;
  venues: VenueInfo[];
}

/** The venue named in the address, if it is a plausible config name. */
export function venueParam(): string | null {
  const v = new URLSearchParams(location.search).get('venue');
  return v && /^[a-z0-9-]+$/.test(v) ? v : null;
}

/** URL of one of the venue's data files: 'stadium.json' or 'tickets.json'. */
export function dataUrl(file: string, venue: string | null = venueParam()): string {
  return `${import.meta.env.BASE_URL}data/${venue ? `venues/${venue}/` : ''}${file}`;
}

/** Every venue the plugin built, or null when the data was supplied by hand. */
export async function loadVenueList(): Promise<VenueList | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/venues.json`);
    return res.ok ? ((await res.json()) as VenueList) : null;
  } catch {
    return null;
  }
}
