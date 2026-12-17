import type { City, Event, Stadium, TransportMode, TransportOption } from '../model';

/**
 * Bengaluru seed data.
 *
 * Source set: the project brief's venue list (December 2026). Confidence values copy that
 * brief's own "data status" notes. Nothing here was re-checked by the app; `lastVerifiedAt`
 * stays null until someone verifies a record against a primary source.
 *
 * Coordinates are approximate map positions used only for "distance from you" and are labelled
 * that way in the UI; directions links use the address text, not these numbers.
 */

const SEED = 'Project seed data set (Dec 2026)';
const COORD = 'Approximate map position, not surveyed; used for distance only';
const NONE = 'Not in the source set';

export const stadiums: Stadium[] = [
  {
    id: 'chinnaswamy',
    modelId: 'blr-chinnaswamy',
    name: 'M. Chinnaswamy Stadium',
    alternateName: null,
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    sport: 'Cricket',
    sportKey: 'cricket',
    address: { value: 'Mahatma Gandhi Road, near Cubbon Road, Shivaji Nagar, Bengaluru, Karnataka 560001', confidence: 'verified', source: SEED },
    alternateAddresses: [],
    coordinates: { value: { lat: 12.9788, lng: 77.5996 }, confidence: 'approximate', source: COORD },
    capacity: { value: 40000, confidence: 'verified', source: SEED },
    capacityNote: null,
    area: { value: 'About 16 acres', confidence: 'approximate', source: SEED },
    description: 'Cricket ground in central Bengaluru, beside Cubbon Park.',
    heroImage: null,
    modelUrl: 'data/venues/blr-chinnaswamy/stadium.json',
    dataConfidence: 'approximate',
    lastVerifiedAt: null,
    dataStatus: 'Address and capacity verified; area approximate; gate list incomplete.',
    transportAnchor: { value: 'Cubbon Park Metro Station, about 450 m away', confidence: 'approximate', source: SEED },
  },
  {
    id: 'kanteerava',
    modelId: 'blr-kanteerava',
    name: 'Sree Kanteerava Stadium',
    alternateName: null,
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    sport: 'Multi-purpose (football, athletics)',
    sportKey: 'football',
    address: { value: "2, Raja Ram Mohan Roy Road, Nunegundlapalli, D'Souza Layout, Bengaluru 560001", confidence: 'unverified', source: SEED },
    alternateAddresses: [],
    coordinates: { value: { lat: 12.9697, lng: 77.593 }, confidence: 'approximate', source: COORD },
    capacity: { value: 25810, confidence: 'approximate', source: SEED },
    capacityNote: null,
    area: { value: null, confidence: 'unverified', source: NONE },
    description: 'Multi-purpose stadium in central Bengaluru, near Cubbon Park. The 3D model shows a football layout; the running track is not modelled.',
    heroImage: null,
    modelUrl: 'data/venues/blr-kanteerava/stadium.json',
    dataConfidence: 'unverified',
    lastVerifiedAt: null,
    dataStatus: 'Address and capacity sourced; area and complete gate list unverified.',
    transportAnchor: { value: 'Central Bengaluru, near Cubbon Park (nearest stop not named in source)', confidence: 'approximate', source: SEED },
  },
  {
    id: 'football-stadium',
    modelId: 'blr-football-stadium',
    name: 'Bangalore Football Stadium',
    alternateName: 'Karnataka State Football Association Stadium',
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    sport: 'Football',
    sportKey: 'football',
    address: { value: 'Magrath Road, Bengaluru', confidence: 'unverified', source: SEED },
    alternateAddresses: ['24 Anthony Nicholas Street, Ashok Nagar, Bengaluru 560025'],
    coordinates: { value: { lat: 12.9689, lng: 77.6103 }, confidence: 'approximate', source: COORD },
    capacity: { value: null, confidence: 'unverified', source: 'Sources disagree: 40,000 and 8,400' },
    capacityNote: 'Capacity under review: sources list 40,000 and 8,400.',
    area: { value: null, confidence: 'unverified', source: NONE },
    description: 'Football stadium in central-east Bengaluru.',
    heroImage: null,
    modelUrl: 'data/venues/blr-football-stadium/stadium.json',
    dataConfidence: 'unverified',
    lastVerifiedAt: null,
    dataStatus: 'Capacity under review (sources conflict); area unverified; two address listings.',
    transportAnchor: { value: null, confidence: 'unverified', source: NONE },
  },
  {
    id: 'hockey-stadium',
    modelId: 'blr-hockey-stadium',
    name: 'Bangalore Hockey Stadium',
    alternateName: 'KSHA Hockey Stadium',
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    sport: 'Field hockey',
    sportKey: 'hockey',
    address: { value: 'Akkithimmanahalli, Bengaluru', confidence: 'unverified', source: SEED },
    alternateAddresses: [],
    coordinates: { value: { lat: 12.9574, lng: 77.6005 }, confidence: 'approximate', source: COORD },
    capacity: { value: 7000, confidence: 'unverified', source: SEED },
    capacityNote: null,
    area: { value: null, confidence: 'unverified', source: NONE },
    description: 'Field hockey stadium in Bengaluru.',
    heroImage: null,
    modelUrl: 'data/venues/blr-hockey-stadium/stadium.json',
    dataConfidence: 'unverified',
    lastVerifiedAt: null,
    dataStatus: 'Address and capacity sourced; area and gate list unverified.',
    transportAnchor: { value: null, confidence: 'unverified', source: NONE },
  },
];

/** Gates named in the source set. Their positions on the demo model are not mapped. */
export const sourcedGates: Record<string, Array<{ name: string; location: string }>> = {
  chinnaswamy: [{ name: 'Gate 4', location: 'Cubbon Road, Shivaji Nagar' }],
};

export const bengaluru: City = {
  id: 'bengaluru',
  name: 'Bengaluru',
  state: 'Karnataka',
  country: 'India',
  centre: { lat: 12.9716, lng: 77.5946 },
  stadiumIds: stadiums.map((s) => s.id),
};

/** Demo fixtures only. No real match, date or team is implied. */
export const events: Event[] = [
  { id: 'demo-t20', stadiumId: 'chinnaswamy', title: 'Demo T20 Fixture', sport: 'Cricket', startsAt: '2027-04-10T19:30:00+05:30', isSynthetic: true, sellingFast: true },
  { id: 'demo-odi', stadiumId: 'chinnaswamy', title: 'Demo One-Day Fixture', sport: 'Cricket', startsAt: '2027-05-02T14:00:00+05:30', isSynthetic: true, sellingFast: false },
  { id: 'demo-league', stadiumId: 'kanteerava', title: 'Demo League Match', sport: 'Football', startsAt: '2027-02-14T19:00:00+05:30', isSynthetic: true, sellingFast: false },
  { id: 'demo-cup', stadiumId: 'football-stadium', title: 'Demo Cup Tie', sport: 'Football', startsAt: '2027-01-24T18:30:00+05:30', isSynthetic: true, sellingFast: false },
  { id: 'demo-hockey', stadiumId: 'hockey-stadium', title: 'Demo Hockey Match', sport: 'Field hockey', startsAt: '2027-03-06T17:00:00+05:30', isSynthetic: true, sellingFast: false },
];

const MODES: Array<{ mode: TransportMode; label: string; travel: 'transit' | 'driving' | 'walking' | 'bicycling'; access: string }> = [
  { mode: 'metro', label: 'Metro', travel: 'transit', access: 'Check lift availability at the station before travelling.' },
  { mode: 'bus', label: 'Bus', travel: 'transit', access: 'Low-floor buses are not guaranteed on every route.' },
  { mode: 'train', label: 'Train', travel: 'transit', access: 'Allow time for the onward connection from the railway station.' },
  { mode: 'auto-taxi', label: 'Auto-rickshaw or taxi', travel: 'driving', access: 'Ask for drop-off at an accessible entrance; drop-off points are not verified.' },
  { mode: 'car', label: 'Car', travel: 'driving', access: 'Parking shown in the 3D view is a demo layout, not real parking.' },
  { mode: 'bike', label: 'Bike or two-wheeler', travel: 'driving', access: 'Two-wheeler parking is not verified.' },
  { mode: 'walking', label: 'Walking', travel: 'walking', access: 'Pavement conditions are not verified.' },
];

export function mapsUrl(destination: string, travel: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=${travel}`;
}

/**
 * Transport options for a venue. Only the Chinnaswamy metro anchor comes from the source set;
 * every other stop is shown as unavailable with a Maps link, rather than guessed.
 */
export function transportFor(stadium: Stadium): TransportOption[] {
  const dest = `${stadium.name}, ${stadium.address.value ?? stadium.city}`;
  return MODES.map(({ mode, label, travel, access }) => {
    const base: TransportOption = {
      mode,
      label,
      nearestStop: { value: null, confidence: 'unverified', source: 'Nearest stop not in the source set: check Maps' },
      walkingMinutes: { value: null, confidence: 'unverified', source: 'Unavailable' },
      route: 'Use the Maps link for a current route.',
      mapsUrl: mapsUrl(dest, travel),
      accessibility: access,
      status: 'estimated',
    };
    if (stadium.id === 'chinnaswamy' && mode === 'metro') {
      return {
        ...base,
        nearestStop: { value: 'Cubbon Park Metro Station', confidence: 'approximate', source: SEED },
        // 450 m at about 80 m a minute.
        walkingMinutes: { value: 6, confidence: 'approximate', source: 'Estimated from about 450 m at walking pace' },
        route: 'About 450 m from Cubbon Park Metro Station to the stadium. Follow signs towards Cubbon Road.',
      };
    }
    if (mode === 'walking') return { ...base, route: `Walking directions to ${stadium.name} from where you are.` };
    if (stadium.id === 'kanteerava' && (mode === 'metro' || mode === 'bus')) {
      return { ...base, route: 'The stadium is near Cubbon Park in central Bengaluru; check Maps for the nearest stop.' };
    }
    return base;
  });
}
