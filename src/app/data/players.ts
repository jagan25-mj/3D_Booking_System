import type { SportId } from './sports';

/**
 * Famous players. Facts are long-standing career records (as of 2025); current team, photo and
 * biography are fetched live (TheSportsDB and Wikipedia) so they don't go stale here.
 */
export interface Player {
  id: string;
  name: string;
  wiki: string;
  sport: SportId;
  country: string;
  flag: string;
  role: string;
  highlights: string[];
  retired?: boolean;
  /** Stadium ids associated with the player (home grounds, famous wins). */
  stadiums: string[];
}

export const PLAYERS: Player[] = [
  { id: 'lionel-messi', name: 'Lionel Messi', wiki: 'Lionel Messi', sport: 'football', country: 'Argentina', flag: '🇦🇷', role: 'Forward', highlights: ['FIFA World Cup winner (2022)', "Record 8 Ballon d'Or awards", '4 UEFA Champions League titles with Barcelona'], stadiums: ['camp-nou', 'maracana'] },
  { id: 'cristiano-ronaldo', name: 'Cristiano Ronaldo', wiki: 'Cristiano Ronaldo', sport: 'football', country: 'Portugal', flag: '🇵🇹', role: 'Forward', highlights: ["5 Ballon d'Or awards", 'All-time top scorer in men\'s international football', 'UEFA European Championship winner (2016)'], stadiums: ['old-trafford', 'santiago-bernabeu'] },
  { id: 'kylian-mbappe', name: 'Kylian Mbappé', wiki: 'Kylian Mbappé', sport: 'football', country: 'France', flag: '🇫🇷', role: 'Forward', highlights: ['FIFA World Cup winner (2018)', 'Hat-trick in the 2022 World Cup final'], stadiums: ['santiago-bernabeu', 'stade-de-france'] },
  { id: 'erling-haaland', name: 'Erling Haaland', wiki: 'Erling Haaland', sport: 'football', country: 'Norway', flag: '🇳🇴', role: 'Striker', highlights: ['Record 36 goals in a 38-game Premier League season (2022–23)', 'UEFA Champions League winner (2023)'], stadiums: ['wembley-stadium'] },
  { id: 'virat-kohli', name: 'Virat Kohli', wiki: 'Virat Kohli', sport: 'cricket', country: 'India', flag: '🇮🇳', role: 'Batter', highlights: ['Most centuries in One Day Internationals', 'ICC Cricket World Cup winner (2011)', 'T20 World Cup winner (2024)'], stadiums: ['narendra-modi-stadium', 'wankhede-stadium'] },
  { id: 'sachin-tendulkar', name: 'Sachin Tendulkar', wiki: 'Sachin Tendulkar', sport: 'cricket', country: 'India', flag: '🇮🇳', role: 'Batter', retired: true, highlights: ['100 international centuries', 'Most runs in Test and ODI cricket', 'ICC Cricket World Cup winner (2011)'], stadiums: ['wankhede-stadium', 'eden-gardens'] },
  { id: 'jasprit-bumrah', name: 'Jasprit Bumrah', wiki: 'Jasprit Bumrah', sport: 'cricket', country: 'India', flag: '🇮🇳', role: 'Fast bowler', highlights: ['Player of the Tournament, T20 World Cup 2024', 'ICC Test Cricketer of the Year (2024)'], stadiums: ['wankhede-stadium', 'melbourne-cricket-ground'] },
  { id: 'ellyse-perry', name: 'Ellyse Perry', wiki: 'Ellyse Perry', sport: 'cricket', country: 'Australia', flag: '🇦🇺', role: 'All-rounder', highlights: ['Multiple T20 World Cup titles with Australia', 'Represented Australia at both cricket and football World Cups'], stadiums: ['melbourne-cricket-ground'] },
  { id: 'lebron-james', name: 'LeBron James', wiki: 'LeBron James', sport: 'basketball', country: 'United States', flag: '🇺🇸', role: 'Forward', highlights: ["NBA's all-time leading scorer", '4 NBA championships', '4 NBA MVP awards'], stadiums: ['crypto-com-arena', 'madison-square-garden'] },
  { id: 'stephen-curry', name: 'Stephen Curry', wiki: 'Stephen Curry', sport: 'basketball', country: 'United States', flag: '🇺🇸', role: 'Point guard', highlights: ['NBA record for career three-pointers', '4 NBA championships', 'Olympic gold medal (2024)'], stadiums: ['madison-square-garden'] },
  { id: 'novak-djokovic', name: 'Novak Djokovic', wiki: 'Novak Djokovic', sport: 'tennis', country: 'Serbia', flag: '🇷🇸', role: 'Singles player', highlights: ['24 Grand Slam singles titles', 'Olympic gold medal (2024)', 'Record weeks as world No. 1'], stadiums: ['rod-laver-arena', 'centre-court', 'arthur-ashe-stadium'] },
  { id: 'serena-williams', name: 'Serena Williams', wiki: 'Serena Williams', sport: 'tennis', country: 'United States', flag: '🇺🇸', role: 'Singles player', retired: true, highlights: ['23 Grand Slam singles titles', '4 Olympic gold medals'], stadiums: ['arthur-ashe-stadium', 'centre-court'] },
  { id: 'carlos-alcaraz', name: 'Carlos Alcaraz', wiki: 'Carlos Alcaraz', sport: 'tennis', country: 'Spain', flag: '🇪🇸', role: 'Singles player', highlights: ['Youngest year-end world No. 1 in ATP history (2022)', 'Wimbledon and French Open champion'], stadiums: ['centre-court', 'court-philippe-chatrier'] },
  { id: 'lewis-hamilton', name: 'Lewis Hamilton', wiki: 'Lewis Hamilton', sport: 'f1', country: 'United Kingdom', flag: '🇬🇧', role: 'Driver', highlights: ['7 Formula 1 World Championships (joint record)', 'Most race wins and pole positions in F1 history'], stadiums: ['silverstone', 'monza'] },
  { id: 'max-verstappen', name: 'Max Verstappen', wiki: 'Max Verstappen', sport: 'f1', country: 'Netherlands', flag: '🇳🇱', role: 'Driver', highlights: ['4 consecutive Formula 1 World Championships (2021–2024)', 'Record 19 wins in a single season (2023)'], stadiums: ['yas-marina', 'suzuka'] },
  { id: 'pv-sindhu', name: 'P. V. Sindhu', wiki: 'P. V. Sindhu', sport: 'badminton', country: 'India', flag: '🇮🇳', role: "Women's singles", highlights: ['BWF World Champion (2019)', 'Olympic silver (2016) and bronze (2020)'], stadiums: ['istora-senayan', 'axiata-arena'] },
  { id: 'viktor-axelsen', name: 'Viktor Axelsen', wiki: 'Viktor Axelsen', sport: 'badminton', country: 'Denmark', flag: '🇩🇰', role: "Men's singles", highlights: ["Olympic gold in men's singles (2020 and 2024)", 'Two-time BWF World Champion'], stadiums: ['istora-senayan', 'axiata-arena'] },
  { id: 'usain-bolt', name: 'Usain Bolt', wiki: 'Usain Bolt', sport: 'athletics', country: 'Jamaica', flag: '🇯🇲', role: 'Sprinter', retired: true, highlights: ['100 m world record: 9.58 s', '200 m world record: 19.19 s', '8 Olympic gold medals'], stadiums: ['london-stadium'] },
  { id: 'shohei-ohtani', name: 'Shohei Ohtani', wiki: 'Shohei Ohtani', sport: 'baseball', country: 'Japan', flag: '🇯🇵', role: 'Pitcher and designated hitter', highlights: ['Multiple MLB MVP awards', 'First player with 50 home runs and 50 stolen bases in a season (2024)', 'World Series champion (2024)'], stadiums: ['dodger-stadium', 'tokyo-dome'] },
  { id: 'wayne-gretzky', name: 'Wayne Gretzky', wiki: 'Wayne Gretzky', sport: 'ice-hockey', country: 'Canada', flag: '🇨🇦', role: 'Centre', retired: true, highlights: ['NHL record 894 regular-season goals', '4 Stanley Cups', '"The Great One"'], stadiums: ['crypto-com-arena', 'bell-centre'] },
];

export const playerById = (id: string | undefined): Player | undefined => PLAYERS.find((p) => p.id === id);
