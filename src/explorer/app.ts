import './ui/theme.css';
import { formatCountdown } from './booking';
import { onSessionChange, session, setUser } from './context';
import { stadiums } from './data/bengaluru';
import { renderAuth } from './ui/authView';
import { renderBooking, renderBookings, renderCheckout, renderSamplePlayback, renderSplit } from './ui/checkoutView';
import { renderCity } from './ui/cityView';
import { $, badge, CONFIDENCE, html, mount, prefs, savePrefs } from './ui/dom';
import { renderSeats } from './ui/seatsView';
import { parseRoute } from './ui/shared';
import { renderStadium } from './ui/stadiumView';

/** Routes that need a signed-in user; everything else works for guests. */
const PROTECTED = new Set(['checkout', 'bookings', 'booking']);

function renderDataQuality(host: HTMLElement): void {
  mount(
    host,
    html`<h1 class="x-h1">Data quality</h1>
    <p>Admin view: what each venue record rests on. Anything marked demo was made up for the prototype.</p>
    <ul class="x-list x-list--plain">${Object.entries(CONFIDENCE).map(([k, v]) => html`<li>${badge(k as keyof typeof CONFIDENCE)} ${v.text}</li>`)}</ul>
    <div class="x-tablewrap"><table class="x-table">
      <caption class="sr-only">Field confidence by venue</caption>
      <thead><tr><th scope="col">Venue</th><th scope="col">Record</th><th scope="col">Address</th><th scope="col">Capacity</th><th scope="col">Area</th><th scope="col">Coordinates</th><th scope="col">Gates & facilities</th><th scope="col">Last verified</th></tr></thead>
      <tbody>${stadiums.map(
        (s) => html`<tr><th scope="row">${s.name}<br><span class="x-muted">${s.dataStatus}</span></th><td>${badge(s.dataConfidence)}</td><td>${badge(s.address.confidence)}</td><td>${badge(s.capacity.confidence)}${s.capacityNote ? html`<br><span class="x-review">${s.capacityNote}</span>` : ''}</td><td>${badge(s.area.confidence)}</td><td>${badge(s.coordinates.confidence)}</td><td>${badge('synthetic-demo')}</td><td>${s.lastVerifiedAt ?? 'Never'}</td></tr>`,
      )}</tbody></table></div>`,
  );
}

async function route(main: HTMLElement): Promise<void> {
  const r = parseRoute();
  window.scrollTo({ top: 0 });
  if (PROTECTED.has(r.name)) {
    await session.ready;
    if (!session.user) {
      location.replace(`#/login?next=${encodeURIComponent(location.hash.slice(1))}`);
      return;
    }
  }
  try {
    switch (r.name) {
      case 'city':
        return renderCity(main);
      case 'stadium':
        return await renderStadium(main, r);
      case 'seats':
        await session.ready;
        return await renderSeats(main, r);
      case 'checkout':
        return await renderCheckout(main, r);
      case 'booking':
        return await renderBooking(main, r);
      case 'bookings':
        return renderBookings(main);
      case 'split':
        return renderSplit(main, r);
      case 'playback':
        return renderSamplePlayback(main);
      case 'data-quality':
        return renderDataQuality(main);
      case 'login':
      case 'signup':
      case 'forgot':
      case 'reset':
        return await renderAuth(main, r, r.name);
      default:
        mount(main, html`<div class="x-empty"><h1 class="x-h2">Page not found</h1><a class="x-btn" href="#/city/bengaluru">Go to Bengaluru</a></div>`);
    }
  } catch (err) {
    console.error(err);
    mount(main, html`<div class="x-empty" role="alert"><h1 class="x-h2">Something went wrong</h1><p>${String((err as Error)?.message ?? err)}</p><a class="x-btn" href="#/city/bengaluru">Start again</a></div>`);
  } finally {
    // Move focus to the new page's heading for keyboard and screen-reader users.
    const h = main.querySelector<HTMLElement>('h1');
    if (h && document.activeElement === document.body) {
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  }
}

function account(host: HTMLElement): void {
  const u = session.user;
  mount(
    host,
    u
      ? html`<a href="#/bookings" class="x-navlink">My bookings</a><span class="x-muted x-hide-sm">${u.name}${u.isDemo ? ' (demo)' : ''}</span><button type="button" class="x-btn x-btn--sm" id="logout">Sign out</button>`
      : html`<a href="#/login" class="x-btn x-btn--sm">Sign in</a>`,
  );
  $(host, '#logout')?.addEventListener('click', async () => {
    await session.provider?.logout();
    setUser(null);
    location.hash = '#/city/bengaluru';
  });
}

export function startExplorer(): void {
  document.getElementById('app')?.remove();
  document.getElementById('loading')?.remove();
  document.body.classList.add('x-body');
  document.title = 'Stadiums in Bengaluru · Stadium Seat View';
  const root = document.createElement('div');
  root.className = 'x-app';
  root.innerHTML = html`
    <a class="x-skip" href="#x-main">Skip to content</a>
    <header class="x-top">
      <a class="x-brand" href="#/city/bengaluru"><span class="x-brand__mark" aria-hidden="true"></span>Stadium Seat View <span class="x-muted">· Bengaluru</span></a>
      <nav class="x-topnav" aria-label="Main">
        <label class="x-check x-check--sm"><input type="checkbox" id="reduce3d" ${prefs.reduce3d ? 'checked' : ''}> Reduce 3D effects</label>
        <div id="account" class="x-account"></div>
      </nav>
    </header>
    <main id="x-main" class="x-main" tabindex="-1"></main>
    <footer class="x-foot"><p>Prototype. Venue facts carry a data-confidence badge; seat maps, gates, facilities, food, events and payments are demo data. <a href="#/data-quality">Data quality</a> · <a href="#/playback/sample">Sample transaction</a> · <a href="?explorer=0">Classic 3D viewer</a></p></footer>
    <div id="x-live" class="sr-only" aria-live="polite"></div>`.html;
  document.body.append(root);
  const main = root.querySelector<HTMLElement>('#x-main')!;
  const acct = root.querySelector<HTMLElement>('#account')!;
  root.querySelector<HTMLInputElement>('#reduce3d')!.addEventListener('change', (e) => {
    prefs.reduce3d = (e.target as HTMLInputElement).checked;
    savePrefs();
    document.documentElement.classList.toggle('x-reduce', prefs.reduce3d);
    void route(main);
  });
  document.documentElement.classList.toggle('x-reduce', prefs.reduce3d);

  if (!location.hash.startsWith('#/')) history.replaceState(null, '', '#/city/bengaluru');
  window.addEventListener('hashchange', () => void route(main));
  onSessionChange(() => account(acct));
  void session.ready.then(() => account(acct));
  account(acct);
  void route(main);

  // One clock for every hold countdown on the page; expired holds re-render the page.
  setInterval(() => {
    document.querySelectorAll<HTMLElement>('[data-countdown]').forEach((el) => {
      const left = (Number(el.dataset.countdown) - Date.now()) / 1000;
      el.textContent = formatCountdown(left);
      if (left <= 0 && !el.dataset.expired) {
        el.dataset.expired = '1';
        void route(main);
      }
    });
  }, 1000);
}
