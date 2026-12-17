/**
 * The site is served as static files (Render static site). React Router pages such as
 * /explore or /stadiums/wembley-stadium have no file of their own, so after `vite build` we copy
 * dist/index.html to each known route and to dist/404.html (served for any other path, such as
 * /matches/<id>), so deep links and refreshes work without host rewrite rules.
 */
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const dist = resolve(import.meta.dirname, '..', 'dist');
const index = resolve(dist, 'index.html');
const ids = (file) => [...readFileSync(resolve(import.meta.dirname, '..', file), 'utf8').matchAll(/\{ id: '([a-z0-9-]+)'/g)].map((m) => m[1]);

const routes = [
  'explore',
  'stadiums',
  'matches',
  'players',
  'food',
  'saved',
  ...ids('src/app/data/stadiums.ts').map((id) => `stadiums/${id}`),
  ...ids('src/app/data/players.ts').map((id) => `players/${id}`),
];

for (const r of routes) {
  const out = resolve(dist, r, 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  copyFileSync(index, out);
}
copyFileSync(index, resolve(dist, '404.html'));
console.log(`spa-fallback: ${routes.length} routes + 404.html`);
