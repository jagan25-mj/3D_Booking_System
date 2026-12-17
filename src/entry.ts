/**
 * Picks the experience. The City Explorer (Bengaluru) is the default; the original 3D viewer
 * keeps every route it had:
 * - `?venue=<name>` and seat links (`#S-214-R12-N07`) open the 3D viewer as before;
 * - `?explorer=0` opens the classic viewer on the default venue;
 * - building with VITE_CITY_EXPLORER=off turns the explorer off entirely (feature flag).
 * Each experience is a separate chunk, so the explorer loads without three.js.
 */
const params = new URLSearchParams(location.search);
const hash = location.hash;
const flagOn = import.meta.env.VITE_CITY_EXPLORER !== 'off';
const classic = !flagOn || params.has('venue') || params.get('explorer') === '0' || (hash.length > 1 && !hash.startsWith('#/'));

if (classic) void import('./main');
else void import('./explorer/app').then((m) => m.startExplorer());
