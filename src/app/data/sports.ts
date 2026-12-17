/** The sports the site covers. `engine` is the 3D venue config used to preview a stadium of this sport. */
export type SportId =
  | 'cricket'
  | 'football'
  | 'basketball'
  | 'tennis'
  | 'badminton'
  | 'baseball'
  | 'rugby'
  | 'hockey'
  | 'athletics'
  | 'volleyball'
  | 'f1'
  | 'ice-hockey'
  | 'american-football';

export interface Sport {
  id: SportId;
  name: string;
  icon: string;
  /** Accent colour for chips and markers. */
  color: string;
  /** Wikipedia article whose lead image illustrates the sport. */
  wiki: string;
  /** TheSportsDB sport name, for match listings. */
  sportsDb?: string;
  /** Which 3D venue model (stadium-3d.html?venue=) suits this sport best. */
  engine: string;
}

export const SPORTS: Sport[] = [
  { id: 'football', name: 'Football', icon: '⚽', color: '#22c55e', wiki: 'Association football', sportsDb: 'Soccer', engine: 'default' },
  { id: 'cricket', name: 'Cricket', icon: '🏏', color: '#eab308', wiki: 'Cricket', sportsDb: 'Cricket', engine: 'cricket' },
  { id: 'basketball', name: 'Basketball', icon: '🏀', color: '#f97316', wiki: 'Basketball', sportsDb: 'Basketball', engine: 'basketball' },
  { id: 'tennis', name: 'Tennis', icon: '🎾', color: '#a3e635', wiki: 'Tennis', sportsDb: 'Tennis', engine: 'basketball' },
  { id: 'badminton', name: 'Badminton', icon: '🏸', color: '#38bdf8', wiki: 'Badminton', engine: 'basketball' },
  { id: 'baseball', name: 'Baseball', icon: '⚾', color: '#f43f5e', wiki: 'Baseball', sportsDb: 'Baseball', engine: 'four-stands' },
  { id: 'rugby', name: 'Rugby', icon: '🏉', color: '#a855f7', wiki: 'Rugby union', sportsDb: 'Rugby', engine: 'default' },
  { id: 'hockey', name: 'Field hockey', icon: '🏑', color: '#14b8a6', wiki: 'Field hockey', sportsDb: 'Field Hockey', engine: 'four-stands' },
  { id: 'athletics', name: 'Athletics', icon: '🏃', color: '#fb7185', wiki: 'Sport of athletics', engine: 'default' },
  { id: 'volleyball', name: 'Volleyball', icon: '🏐', color: '#facc15', wiki: 'Volleyball', sportsDb: 'Volleyball', engine: 'basketball' },
  { id: 'f1', name: 'Formula 1', icon: '🏎️', color: '#ef4444', wiki: 'Formula One', sportsDb: 'Motorsport', engine: 'f1' },
  { id: 'ice-hockey', name: 'Ice hockey', icon: '🏒', color: '#60a5fa', wiki: 'Ice hockey', sportsDb: 'Ice Hockey', engine: 'basketball' },
  { id: 'american-football', name: 'American football', icon: '🏈', color: '#d97706', wiki: 'American football', sportsDb: 'American Football', engine: 'four-stands' },
];

export const sportById = (id: string): Sport | undefined => SPORTS.find((s) => s.id === id);
