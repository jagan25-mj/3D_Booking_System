import type { SportId } from './sports';

/**
 * Real venues. Coordinates, capacity, opening date and address come from Wikidata (queried 2026-12-17);
 * a few the query missed were filled in from their Wikipedia articles. Photos and descriptions are
 * fetched from Wikipedia at runtime (see lib/wiki.ts). `teams` are tenant names as TheSportsDB spells
 * them, used to look up real fixtures and results.
 */
export interface Stadium {
  id: string;
  name: string;
  /** English Wikipedia article title. */
  wiki: string;
  city: string;
  country: string;
  /** ISO 3166-1 alpha-2. */
  cc: string;
  continent: 'Asia' | 'Europe' | 'North America' | 'South America' | 'Oceania' | 'Africa';
  address: string;
  lat: number;
  lng: number;
  capacity?: number;
  opened?: number;
  sports: SportId[];
  /** Known for: short, factual notes. */
  features: string[];
  teams?: string[];
  /** 3D model to open in stadium-3d.html (?venue=). Defaults to the sport's model. */
  engine?: string;
  featured?: boolean;
}

export const STADIUMS: Stadium[] = [
  // Cricket
  { id: 'narendra-modi-stadium', name: 'Narendra Modi Stadium', wiki: 'Narendra Modi Stadium', city: 'Ahmedabad', country: 'India', cc: 'IN', continent: 'Asia', address: 'Motera, Ahmedabad, Gujarat 380005, India', lat: 23.09167, lng: 72.5975, capacity: 132000, opened: 1983, sports: ['cricket'], features: ['Largest cricket stadium in the world by capacity', 'Rebuilt and reopened in 2020', 'Hosted the 2023 Cricket World Cup final'], teams: ['Gujarat Titans'], featured: true },
  { id: 'melbourne-cricket-ground', name: 'Melbourne Cricket Ground', wiki: 'Melbourne Cricket Ground', city: 'Melbourne', country: 'Australia', cc: 'AU', continent: 'Oceania', address: '120 Brunton Avenue, East Melbourne VIC 3002, Australia', lat: -37.819943, lng: 144.983447, capacity: 100024, opened: 1853, sports: ['cricket', 'athletics'], features: ['Largest stadium in the Southern Hemisphere', 'Main stadium of the 1956 Olympic Games', 'Home of the Boxing Day Test and the AFL Grand Final'], featured: true },
  { id: 'lords', name: "Lord's Cricket Ground", wiki: "Lord's", city: 'London', country: 'United Kingdom', cc: 'GB', continent: 'Europe', address: "St John's Wood Road, London NW8 8QN, United Kingdom", lat: 51.5294, lng: -0.1727, capacity: 31100, opened: 1814, sports: ['cricket'], features: ['Known as the "Home of Cricket"', 'The futuristic Media Centre overlooks the ground', 'The pitch slopes about 2.5 m from one side to the other'] },
  { id: 'eden-gardens', name: 'Eden Gardens', wiki: 'Eden Gardens', city: 'Kolkata', country: 'India', cc: 'IN', continent: 'Asia', address: 'Maidan, B.B.D. Bagh, Kolkata, West Bengal 700021, India', lat: 22.564444, lng: 88.343333, capacity: 68000, opened: 1864, sports: ['cricket'], features: ['One of the oldest cricket grounds in India', 'Hosted the 1987 Cricket World Cup final'], teams: ['Kolkata Knight Riders'] },
  { id: 'wankhede-stadium', name: 'Wankhede Stadium', wiki: 'Wankhede Stadium', city: 'Mumbai', country: 'India', cc: 'IN', continent: 'Asia', address: 'D Road, Churchgate, Mumbai, Maharashtra 400020, India', lat: 18.938917, lng: 72.825722, capacity: 33108, opened: 1975, sports: ['cricket'], features: ['Hosted the 2011 Cricket World Cup final', 'A short walk from Churchgate railway station'], teams: ['Mumbai Indians'] },

  // Football
  { id: 'wembley-stadium', name: 'Wembley Stadium', wiki: 'Wembley Stadium', city: 'London', country: 'United Kingdom', cc: 'GB', continent: 'Europe', address: 'Wembley Park, London HA9 0WS, United Kingdom', lat: 51.555556, lng: -0.279444, capacity: 90000, opened: 2007, sports: ['football', 'american-football'], features: ['The 133 m Wembley Arch is visible across London', 'Largest stadium in the United Kingdom', 'Home of the England national team and the FA Cup final'], featured: true },
  { id: 'camp-nou', name: 'Spotify Camp Nou', wiki: 'Camp Nou', city: 'Barcelona', country: 'Spain', cc: 'ES', continent: 'Europe', address: "C. d'Arístides Maillol, 12, 08028 Barcelona, Spain", lat: 41.380833, lng: 2.122778, capacity: 105000, opened: 1957, sports: ['football'], features: ['Largest stadium in Europe once its rebuild is complete', 'Home of FC Barcelona'], teams: ['Barcelona'], featured: true },
  { id: 'santiago-bernabeu', name: 'Santiago Bernabéu Stadium', wiki: 'Santiago Bernabéu Stadium', city: 'Madrid', country: 'Spain', cc: 'ES', continent: 'Europe', address: 'Av. de Concha Espina, 1, 28036 Madrid, Spain', lat: 40.45306, lng: -3.68835, capacity: 78297, opened: 1947, sports: ['football'], features: ['Retractable roof and a pitch that slides away beneath the stands', 'Home of Real Madrid'], teams: ['Real Madrid'] },
  { id: 'maracana', name: 'Maracanã Stadium', wiki: 'Maracanã Stadium', city: 'Rio de Janeiro', country: 'Brazil', cc: 'BR', continent: 'South America', address: 'Av. Pres. Castelo Branco, Maracanã, Rio de Janeiro - RJ, 20271-130, Brazil', lat: -22.912222, lng: -43.230278, capacity: 78838, opened: 1950, sports: ['football'], features: ['Hosted the 1950 and 2014 FIFA World Cup finals', 'Opening and closing ceremonies of the 2016 Olympics'], teams: ['Flamengo'], featured: true },
  { id: 'allianz-arena', name: 'Allianz Arena', wiki: 'Allianz Arena', city: 'Munich', country: 'Germany', cc: 'DE', continent: 'Europe', address: 'Werner-Heisenberg-Allee 25, 80939 München, Germany', lat: 48.218775, lng: 11.624753, capacity: 75024, opened: 2005, sports: ['football'], features: ['Inflated ETFE facade panels that light up in colour', 'Home of FC Bayern Munich'], teams: ['Bayern Munich'] },
  { id: 'old-trafford', name: 'Old Trafford', wiki: 'Old Trafford', city: 'Manchester', country: 'United Kingdom', cc: 'GB', continent: 'Europe', address: 'Sir Matt Busby Way, Old Trafford, Manchester M16 0RA, United Kingdom', lat: 53.463056, lng: -2.291389, capacity: 75731, opened: 1910, sports: ['football'], features: ['Nicknamed the "Theatre of Dreams"', 'Home of Manchester United'], teams: ['Manchester United'] },
  { id: 'estadio-azteca', name: 'Estadio Azteca', wiki: 'Estadio Azteca', city: 'Mexico City', country: 'Mexico', cc: 'MX', continent: 'North America', address: 'Calz. de Tlalpan 3465, Coyoacán, 04650 Ciudad de México, Mexico', lat: 19.303056, lng: -99.150556, capacity: 87523, opened: 1966, sports: ['football'], features: ['Hosted the 1970 and 1986 FIFA World Cup finals', 'Opening match venue of the 2026 FIFA World Cup'] },
  { id: 'st-james-park', name: "St James' Park", wiki: "St James' Park", city: 'Newcastle upon Tyne', country: 'United Kingdom', cc: 'GB', continent: 'Europe', address: 'Barrack Road, Newcastle upon Tyne NE1 4ST, United Kingdom', lat: 54.9756, lng: -1.6217, capacity: 52258, opened: 1880, sports: ['football'], features: ['Built into the city centre on a hill', 'Modelled seat by seat in our 3D viewer'], teams: ['Newcastle United'], engine: 'st-james-park', featured: true },

  // Basketball / ice hockey arenas
  { id: 'madison-square-garden', name: 'Madison Square Garden', wiki: 'Madison Square Garden', city: 'New York', country: 'United States', cc: 'US', continent: 'North America', address: '4 Pennsylvania Plaza, New York, NY 10001, United States', lat: 40.750501, lng: -73.993453, capacity: 19812, opened: 1968, sports: ['basketball', 'ice-hockey'], features: ['Built over Pennsylvania Station', 'Home of the New York Knicks and New York Rangers'], teams: ['New York Knicks', 'New York Rangers'], featured: true },
  { id: 'crypto-com-arena', name: 'Crypto.com Arena', wiki: 'Crypto.com Arena', city: 'Los Angeles', country: 'United States', cc: 'US', continent: 'North America', address: '1111 S Figueroa St, Los Angeles, CA 90015, United States', lat: 34.043056, lng: -118.267222, capacity: 19060, opened: 1999, sports: ['basketball', 'ice-hockey'], features: ['Home of the Los Angeles Lakers', 'Part of the L.A. Live district'], teams: ['Los Angeles Lakers'] },
  { id: 'bell-centre', name: 'Bell Centre', wiki: 'Bell Centre', city: 'Montreal', country: 'Canada', cc: 'CA', continent: 'North America', address: '1909 Avenue des Canadiens-de-Montréal, Montreal, QC H4B 5G0, Canada', lat: 45.496111, lng: -73.569444, capacity: 21273, opened: 1996, sports: ['ice-hockey'], features: ['Largest arena in the NHL by capacity', 'Home of the Montreal Canadiens'], teams: ['Montreal Canadiens'] },
  { id: 'scotiabank-arena', name: 'Scotiabank Arena', wiki: 'Scotiabank Arena', city: 'Toronto', country: 'Canada', cc: 'CA', continent: 'North America', address: '40 Bay St., Toronto, ON M5J 2X2, Canada', lat: 43.643333, lng: -79.379167, capacity: 19800, opened: 1999, sports: ['basketball', 'ice-hockey'], features: ['Home of the Toronto Raptors and Toronto Maple Leafs', 'Connected to Union Station'], teams: ['Toronto Raptors', 'Toronto Maple Leafs'] },

  // Tennis
  { id: 'centre-court', name: 'Centre Court, Wimbledon', wiki: 'Centre Court', city: 'London', country: 'United Kingdom', cc: 'GB', continent: 'Europe', address: 'All England Lawn Tennis Club, Church Road, London SW19 5AE, United Kingdom', lat: 51.433722, lng: -0.214056, capacity: 15000, opened: 1922, sports: ['tennis'], features: ['Grass court of The Championships, Wimbledon', 'Retractable roof since 2009'], featured: true },
  { id: 'arthur-ashe-stadium', name: 'Arthur Ashe Stadium', wiki: 'Arthur Ashe Stadium', city: 'New York', country: 'United States', cc: 'US', continent: 'North America', address: 'Flushing Meadows–Corona Park, Queens, NY 11368, United States', lat: 40.749886, lng: -73.847033, capacity: 22547, opened: 1997, sports: ['tennis'], features: ['Largest tennis stadium in the world', 'Main court of the US Open'] },
  { id: 'rod-laver-arena', name: 'Rod Laver Arena', wiki: 'Rod Laver Arena', city: 'Melbourne', country: 'Australia', cc: 'AU', continent: 'Oceania', address: '200 Batman Avenue, Melbourne VIC 3004, Australia', lat: -37.821569, lng: 144.978519, capacity: 14820, opened: 1988, sports: ['tennis', 'basketball'], features: ['Main court of the Australian Open', 'Retractable roof'] },
  { id: 'court-philippe-chatrier', name: 'Court Philippe-Chatrier', wiki: 'Court Philippe-Chatrier', city: 'Paris', country: 'France', cc: 'FR', continent: 'Europe', address: "2 Avenue Gordon Bennett, 75016 Paris, France", lat: 48.8467, lng: 2.2497, capacity: 15000, opened: 1928, sports: ['tennis'], features: ['Clay centre court of the French Open (Roland-Garros)', 'Retractable roof since 2020'] },

  // Badminton
  { id: 'istora-senayan', name: 'Istora Gelora Bung Karno', wiki: 'Istora Gelora Bung Karno', city: 'Jakarta', country: 'Indonesia', cc: 'ID', continent: 'Asia', address: 'Jl. Pintu Satu Senayan, Gelora, Jakarta 10270, Indonesia', lat: -6.220333, lng: 106.80625, capacity: 7166, opened: 1961, sports: ['badminton', 'basketball'], features: ['Venue of the Indonesia Open', 'Famous for its loud badminton crowds'] },
  { id: 'axiata-arena', name: 'Axiata Arena', wiki: 'Axiata Arena', city: 'Kuala Lumpur', country: 'Malaysia', cc: 'MY', continent: 'Asia', address: 'Bukit Jalil National Sports Complex, 57000 Kuala Lumpur, Malaysia', lat: 3.0544, lng: 101.6908, capacity: 16000, opened: 1998, sports: ['badminton'], features: ['Venue of the Malaysia Open', 'Part of the National Sports Complex built for the 1998 Commonwealth Games'] },

  // Baseball
  { id: 'yankee-stadium', name: 'Yankee Stadium', wiki: 'Yankee Stadium', city: 'New York', country: 'United States', cc: 'US', continent: 'North America', address: '1 E 161st St, The Bronx, NY 10451, United States', lat: 40.829569, lng: -73.926392, capacity: 46537, opened: 2009, sports: ['baseball', 'football'], features: ['Home of the New York Yankees', 'Monument Park beyond centre field'], teams: ['New York Yankees'] },
  { id: 'tokyo-dome', name: 'Tokyo Dome', wiki: 'Tokyo Dome', city: 'Tokyo', country: 'Japan', cc: 'JP', continent: 'Asia', address: '1-3-61 Koraku, Bunkyo City, Tokyo 112-0004, Japan', lat: 35.705556, lng: 139.751944, capacity: 55000, opened: 1988, sports: ['baseball'], features: ['Air-supported dome roof nicknamed "the Big Egg"', 'Home of the Yomiuri Giants'], teams: ['Yomiuri Giants'] },
  { id: 'dodger-stadium', name: 'Dodger Stadium', wiki: 'Dodger Stadium', city: 'Los Angeles', country: 'United States', cc: 'US', continent: 'North America', address: '1000 Vin Scully Ave, Los Angeles, CA 90012, United States', lat: 34.073611, lng: -118.24, capacity: 56000, opened: 1962, sports: ['baseball'], features: ['Largest baseball stadium in the world by capacity', 'Home of the Los Angeles Dodgers'], teams: ['Los Angeles Dodgers'] },

  // Rugby
  { id: 'twickenham', name: 'Twickenham Stadium', wiki: 'Twickenham Stadium', city: 'London', country: 'United Kingdom', cc: 'GB', continent: 'Europe', address: 'Whitton Road, Twickenham TW2 7BA, United Kingdom', lat: 51.456111, lng: -0.341667, capacity: 82000, opened: 1909, sports: ['rugby'], features: ['Largest dedicated rugby union stadium in the world', 'Home of England Rugby'] },
  { id: 'eden-park', name: 'Eden Park', wiki: 'Eden Park', city: 'Auckland', country: 'New Zealand', cc: 'NZ', continent: 'Oceania', address: 'Reimers Avenue, Kingsland, Auckland 1024, New Zealand', lat: -36.875278, lng: 174.745, capacity: 50000, opened: 1903, sports: ['rugby', 'cricket'], features: ['Hosted the 1987 and 2011 Rugby World Cup finals', 'Also an international cricket ground'] },
  { id: 'stade-de-france', name: 'Stade de France', wiki: 'Stade de France', city: 'Saint-Denis (Paris)', country: 'France', cc: 'FR', continent: 'Europe', address: '93216 Saint-Denis, France', lat: 48.924444, lng: 2.36, capacity: 81338, opened: 1998, sports: ['rugby', 'football', 'athletics'], features: ['Hosted the 1998 FIFA World Cup final', 'Athletics venue of the Paris 2024 Olympics', 'Movable lower tier over the running track'] },

  // Field hockey
  { id: 'kalinga-stadium', name: 'Kalinga Stadium', wiki: 'Kalinga Stadium', city: 'Bhubaneswar', country: 'India', cc: 'IN', continent: 'Asia', address: 'Nayapalli, Bhubaneswar, Odisha 751012, India', lat: 20.290917, lng: 85.825, capacity: 15000, opened: 1978, sports: ['hockey', 'athletics'], features: ["Hosted the 2018 and 2023 Men's Hockey World Cups"] },
  { id: 'lee-valley-hockey', name: 'Lee Valley Hockey and Tennis Centre', wiki: 'Lee Valley Hockey and Tennis Centre', city: 'London', country: 'United Kingdom', cc: 'GB', continent: 'Europe', address: 'Queen Elizabeth Olympic Park, London E20 3AB, United Kingdom', lat: 51.55305, lng: -0.01513, capacity: 3000, opened: 2014, sports: ['hockey', 'tennis'], features: ["Hosted the 2018 Women's Hockey World Cup", 'In Queen Elizabeth Olympic Park'] },

  // Athletics
  { id: 'japan-national-stadium', name: 'Japan National Stadium', wiki: 'Japan National Stadium', city: 'Tokyo', country: 'Japan', cc: 'JP', continent: 'Asia', address: '10-1 Kasumigaokamachi, Shinjuku City, Tokyo 160-0013, Japan', lat: 35.6778, lng: 139.7145, capacity: 68000, opened: 2019, sports: ['athletics', 'football', 'rugby'], features: ['Designed by Kengo Kuma with a timber-lined roof', 'Main stadium of the Tokyo 2020 Olympics'], featured: true },
  { id: 'london-stadium', name: 'London Stadium', wiki: 'London Stadium', city: 'London', country: 'United Kingdom', cc: 'GB', continent: 'Europe', address: 'Queen Elizabeth Olympic Park, London E20 2ST, United Kingdom', lat: 51.538611, lng: -0.016389, capacity: 62500, opened: 2012, sports: ['athletics', 'football', 'baseball'], features: ['Main stadium of the London 2012 Olympics', 'Home of West Ham United'], teams: ['West Ham United'] },

  // Volleyball
  { id: 'maracanazinho', name: 'Maracanãzinho', wiki: 'Maracanãzinho', city: 'Rio de Janeiro', country: 'Brazil', cc: 'BR', continent: 'South America', address: 'Rua Professor Eurico Rabelo, Maracanã, Rio de Janeiro - RJ, Brazil', lat: -22.913, lng: -43.229, capacity: 11800, opened: 1954, sports: ['volleyball', 'basketball'], features: ['Indoor volleyball venue of the Rio 2016 Olympics', 'Next door to the Maracanã Stadium'] },
  { id: 'ariake-arena', name: 'Ariake Arena', wiki: 'Ariake Arena', city: 'Tokyo', country: 'Japan', cc: 'JP', continent: 'Asia', address: '1-11-1 Ariake, Koto City, Tokyo 135-0063, Japan', lat: 35.6434, lng: 139.7943, capacity: 15000, opened: 2019, sports: ['volleyball', 'basketball'], features: ['Volleyball venue of the Tokyo 2020 Olympics'] },

  // Formula 1
  { id: 'silverstone', name: 'Silverstone Circuit', wiki: 'Silverstone Circuit', city: 'Silverstone', country: 'United Kingdom', cc: 'GB', continent: 'Europe', address: 'Silverstone, Towcester NN12 8TN, United Kingdom', lat: 52.075, lng: -1.016667, opened: 1948, sports: ['f1'], features: ['Hosted the first Formula 1 World Championship race in 1950', 'Home of the British Grand Prix'], featured: true },
  { id: 'circuit-de-monaco', name: 'Circuit de Monaco', wiki: 'Circuit de Monaco', city: 'Monte Carlo', country: 'Monaco', cc: 'MC', continent: 'Europe', address: 'Monte Carlo, Monaco', lat: 43.734722, lng: 7.420556, opened: 1929, sports: ['f1'], features: ['Street circuit through Monte Carlo and the harbour', 'Home of the Monaco Grand Prix'] },
  { id: 'monza', name: 'Autodromo Nazionale Monza', wiki: 'Monza Circuit', city: 'Monza', country: 'Italy', cc: 'IT', continent: 'Europe', address: 'Via Vedano, 5, 20900 Monza MB, Italy', lat: 45.620556, lng: 9.289444, opened: 1922, sports: ['f1'], features: ['Known as the "Temple of Speed"', 'Home of the Italian Grand Prix'] },
  { id: 'suzuka', name: 'Suzuka International Racing Course', wiki: 'Suzuka International Racing Course', city: 'Suzuka', country: 'Japan', cc: 'JP', continent: 'Asia', address: '7992 Inouchō, Suzuka, Mie 510-0295, Japan', lat: 34.8431, lng: 136.541, opened: 1962, sports: ['f1'], features: ['Figure-of-eight layout with a crossover bridge', 'Home of the Japanese Grand Prix'] },
  { id: 'circuit-of-the-americas', name: 'Circuit of the Americas', wiki: 'Circuit of the Americas', city: 'Austin', country: 'United States', cc: 'US', continent: 'North America', address: '9201 Circuit of the Americas Blvd, Austin, TX 78617, United States', lat: 30.1328, lng: -97.6411, opened: 2012, sports: ['f1'], features: ['Home of the United States Grand Prix', 'Steep uphill run to Turn 1'] },
  { id: 'yas-marina', name: 'Yas Marina Circuit', wiki: 'Yas Marina Circuit', city: 'Abu Dhabi', country: 'United Arab Emirates', cc: 'AE', continent: 'Asia', address: 'Yas Island, Abu Dhabi, United Arab Emirates', lat: 24.470244, lng: 54.606075, opened: 2009, sports: ['f1'], features: ['Day-to-night race under floodlights', 'A hotel straddles the track'] },

  // American football
  { id: 'att-stadium', name: 'AT&T Stadium', wiki: 'AT&T Stadium', city: 'Arlington', country: 'United States', cc: 'US', continent: 'North America', address: '1 AT&T Way, Arlington, TX 76011, United States', lat: 32.74769, lng: -97.09288, capacity: 80000, opened: 2009, sports: ['american-football', 'football'], features: ['Retractable roof and one of the largest video boards in sport', 'Home of the Dallas Cowboys'], teams: ['Dallas Cowboys'] },
  { id: 'sofi-stadium', name: 'SoFi Stadium', wiki: 'SoFi Stadium', city: 'Inglewood (Los Angeles)', country: 'United States', cc: 'US', continent: 'North America', address: '1001 Stadium Dr, Inglewood, CA 90301, United States', lat: 33.9504, lng: -118.338, capacity: 70240, opened: 2020, sports: ['american-football', 'football'], features: ['Translucent ETFE roof over an open-air bowl', 'Double-sided oval "Infinity Screen"'], teams: ['Los Angeles Rams'] },
  { id: 'lambeau-field', name: 'Lambeau Field', wiki: 'Lambeau Field', city: 'Green Bay', country: 'United States', cc: 'US', continent: 'North America', address: '1265 Lombardi Ave, Green Bay, WI 54304, United States', lat: 44.501389, lng: -88.062222, capacity: 81441, opened: 1957, sports: ['american-football'], features: ['Oldest continuously operating NFL stadium', 'Home of the Green Bay Packers'], teams: ['Green Bay Packers'] },
  { id: 'metlife-stadium', name: 'MetLife Stadium', wiki: 'MetLife Stadium', city: 'East Rutherford (New York)', country: 'United States', cc: 'US', continent: 'North America', address: '1 MetLife Stadium Dr, East Rutherford, NJ 07073, United States', lat: 40.813611, lng: -74.074444, capacity: 82500, opened: 2010, sports: ['american-football', 'football'], features: ['Venue of the 2026 FIFA World Cup final', 'Home of the New York Giants and New York Jets'], teams: ['New York Giants'] },
];

export const stadiumById = (id: string | undefined): Stadium | undefined => STADIUMS.find((s) => s.id === id);

/** Currency, time zone and main language for each country we list. */
export const COUNTRY_INFO: Record<string, { currency: string; timeZone: string; language: string; flag: string; cuisine: string }> = {
  IN: { currency: 'INR', timeZone: 'Asia/Kolkata', language: 'Hindi, English and regional languages', flag: '🇮🇳', cuisine: 'india' },
  AU: { currency: 'AUD', timeZone: 'Australia/Melbourne', language: 'English', flag: '🇦🇺', cuisine: 'australia' },
  GB: { currency: 'GBP', timeZone: 'Europe/London', language: 'English', flag: '🇬🇧', cuisine: 'uk' },
  ES: { currency: 'EUR', timeZone: 'Europe/Madrid', language: 'Spanish (Catalan in Barcelona)', flag: '🇪🇸', cuisine: 'spain' },
  BR: { currency: 'BRL', timeZone: 'America/Sao_Paulo', language: 'Portuguese', flag: '🇧🇷', cuisine: 'brazil' },
  DE: { currency: 'EUR', timeZone: 'Europe/Berlin', language: 'German', flag: '🇩🇪', cuisine: 'germany' },
  MX: { currency: 'MXN', timeZone: 'America/Mexico_City', language: 'Spanish', flag: '🇲🇽', cuisine: 'mexico' },
  US: { currency: 'USD', timeZone: 'America/New_York', language: 'English', flag: '🇺🇸', cuisine: 'usa' },
  CA: { currency: 'CAD', timeZone: 'America/Toronto', language: 'English and French', flag: '🇨🇦', cuisine: 'usa' },
  FR: { currency: 'EUR', timeZone: 'Europe/Paris', language: 'French', flag: '🇫🇷', cuisine: 'france' },
  ID: { currency: 'IDR', timeZone: 'Asia/Jakarta', language: 'Indonesian', flag: '🇮🇩', cuisine: 'indonesia' },
  MY: { currency: 'MYR', timeZone: 'Asia/Kuala_Lumpur', language: 'Malay and English', flag: '🇲🇾', cuisine: 'malaysia' },
  JP: { currency: 'JPY', timeZone: 'Asia/Tokyo', language: 'Japanese', flag: '🇯🇵', cuisine: 'japan' },
  NZ: { currency: 'NZD', timeZone: 'Pacific/Auckland', language: 'English and Māori', flag: '🇳🇿', cuisine: 'australia' },
  MC: { currency: 'EUR', timeZone: 'Europe/Monaco', language: 'French', flag: '🇲🇨', cuisine: 'france' },
  IT: { currency: 'EUR', timeZone: 'Europe/Rome', language: 'Italian', flag: '🇮🇹', cuisine: 'italy' },
  AE: { currency: 'AED', timeZone: 'Asia/Dubai', language: 'Arabic and English', flag: '🇦🇪', cuisine: 'uae' },
};

/** US venues outside the Eastern time zone. */
const TZ_OVERRIDE: Record<string, string> = {
  'crypto-com-arena': 'America/Los_Angeles',
  'dodger-stadium': 'America/Los_Angeles',
  'sofi-stadium': 'America/Los_Angeles',
  'att-stadium': 'America/Chicago',
  'circuit-of-the-americas': 'America/Chicago',
  'lambeau-field': 'America/Chicago',
  'bell-centre': 'America/Toronto',
  'eden-park': 'Pacific/Auckland',
  'japan-national-stadium': 'Asia/Tokyo',
};

export function stadiumTimeZone(s: Stadium): string {
  return TZ_OVERRIDE[s.id] ?? COUNTRY_INFO[s.cc]?.timeZone ?? 'UTC';
}
