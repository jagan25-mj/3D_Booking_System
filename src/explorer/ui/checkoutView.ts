import { ticketCodeSvg } from '../../data/orders';
import { formatCountdown, FLOW, STATE_LABEL, transition, type BookingEvent } from '../booking';
import { bookingsFor, eventsFor, holds, loadVenue, saveBooking, session, setPicks, stadiumById, type LoadedVenue } from '../context';
import { stadiums } from '../data/bengaluru';
import type { Booking, BookingState, Transaction } from '../model';
import { money, priceBreakdown, splitShares } from '../pricing';
import { $, $$, announce, badge, html, icon, mount, raw, reducedMotion, type Raw } from './dom';
import { fmtDate, type Route } from './shared';
import { seatPrice } from './seatsView';
import { walkFromGate } from './stadiumView';
import { nearestFacilityCards } from './companion';

const draft = { promo: '', method: 'upi' as 'upi' | 'card' | 'wallet', split: 1 };

const METHODS: Array<[typeof draft.method, string]> = [
  ['upi', 'UPI (Demo)'],
  ['card', 'Card (Demo, no card details asked)'],
  ['wallet', 'Wallet (Demo)'],
];

export function nearestGate(lv: LoadedVenue, section: number) {
  const c = lv.model.meta[section].centre;
  return [...lv.layout.gates].sort((a, b) => Math.hypot(a.position!.x - c[0], a.position!.z - c[2]) - Math.hypot(b.position!.x - c[0], b.position!.z - c[2]))[0];
}

function lines(lv: LoadedVenue, ids: string[]) {
  return ids.flatMap((id) => {
    const r = lv.ref(id);
    return r ? [{ seatId: id, label: lv.tickets.category(r.section).label, price: seatPrice(lv, r) }] : [];
  });
}

function summary(p: ReturnType<typeof priceBreakdown>): Raw {
  return html`
    <table class="x-table x-summary">
      <caption class="x-h4">Booking summary</caption>
      <thead><tr><th scope="col">Seat</th><th scope="col">Category</th><th scope="col" class="num">Price</th></tr></thead>
      <tbody>${p.lines.map((l) => html`<tr><td>${l.seatId}</td><td>${l.label}</td><td class="num">${money(l.price)}</td></tr>`)}</tbody>
      <tfoot>
        <tr><th scope="row" colspan="2">Tickets (${p.lines.length})</th><td class="num">${money(p.subtotal)}</td></tr>
        <tr><th scope="row" colspan="2">Convenience fee</th><td class="num">${money(p.convenienceFee)}</td></tr>
        <tr><th scope="row" colspan="2">Taxes</th><td class="num">${money(p.tax)}</td></tr>
        <tr><th scope="row" colspan="2">Discount</th><td class="num">${p.discount ? `−${money(p.discount)}` : money(0)}</td></tr>
        <tr class="x-total"><th scope="row" colspan="2">Total payable</th><td class="num">${money(p.total)}</td></tr>
      </tfoot>
    </table>
    <ul class="x-hint">${p.notes.map((n) => html`<li>${n}</li>`)}</ul>`;
}

export async function renderCheckout(host: HTMLElement, route: Route): Promise<void> {
  const venue = stadiumById(route.id ?? '');
  if (!venue) return void mount(host, html`<p class="x-empty">Stadium not found.</p>`);
  const ev = eventsFor(venue.id).find((e) => e.id === route.params.get('event')) ?? eventsFor(venue.id)[0];
  const hold = holds.holdFor(venue.id, ev.id);
  if (!hold) {
    return void mount(
      host,
      html`<div class="x-empty" role="alert"><h1 class="x-h2">No seats are held</h1><p>Your hold may have run out after 10 minutes, or you released it. Your picks are kept, so you can hold them again.</p>
        <a class="x-btn x-btn--primary" href="#/seats/${venue.id}?event=${ev.id}">Back to seats</a></div>`,
    );
  }
  const lv = await loadVenue(venue);
  const p = priceBreakdown(lines(lv, hold.seatIds), 'INR', draft.promo || null);
  const shares = splitShares(p.total, draft.split);
  mount(
    host,
    html`
    <nav class="x-crumbs" aria-label="Breadcrumb"><a href="#/stadium/${venue.id}">${venue.name}</a> › <a href="#/seats/${venue.id}?event=${ev.id}">Seats</a> › <span aria-current="page">Checkout</span></nav>
    <h1 class="x-h1">Review and pay</h1>
    <p class="x-proto" role="note">${icon('check')} Prototype: no real payment is processed and no real ticket is created.</p>
    <div class="x-split x-split--checkout">
      <div>
        <section class="x-card">
          <p class="x-holdbar" role="timer" aria-live="off">${icon('clock')} Seats held for <strong data-countdown="${hold.expiresAt}">${formatCountdown(holds.secondsLeft(hold))}</strong>
            <button type="button" class="x-btn x-btn--sm" id="release">Release seats</button></p>
          <p class="x-muted">${ev.title} · ${fmtDate(ev.startsAt)} · ${venue.name}</p>
          ${summary(p)}
          <form id="promo-form" class="x-row x-row--wrap"><label for="promo" class="x-label">Promo code</label>
            <input id="promo" class="x-input x-input--sm" value="${draft.promo}" autocomplete="off" placeholder="Try DEMO10"><button class="x-btn x-btn--sm">Apply</button></form>
        </section>
      </div>
      <div>
        <section class="x-card">
          <h2 class="x-h3">Payment</h2>
          <fieldset class="x-field"><legend class="x-label">Method</legend>
            ${METHODS.map(([m, label]) => html`<label class="x-radio"><input type="radio" name="method" value="${m}" ${draft.method === m ? raw('checked') : ''}> ${label}</label>`)}
          </fieldset>
          <details class="x-split-pay" ${draft.split > 1 ? raw('open') : ''}>
            <summary>Split payment with your group</summary>
            <label class="x-label" for="split-n">People paying</label>
            <input id="split-n" class="x-input x-input--sm" type="number" min="1" max="${hold.seatIds.length}" value="${draft.split}">
            <p>${shares.length} share${shares.length > 1 ? 's' : ''}: ${shares.map((s) => money(s)).join(' + ')}</p>
            <button type="button" class="x-btn x-btn--sm" id="split-link">Copy split-payment link (demo)</button>
            <p class="x-hint" id="split-out" aria-live="polite">Demo link: it shows each person's share; it cannot take a payment.</p>
          </details>
          <button type="button" class="x-btn x-btn--primary x-btn--lg x-btn--block" id="pay">Pay ${money(p.total)} (demo)</button>
          <p class="x-hint">Paying as ${session.user!.email}. Nothing is charged.</p>
        </section>
      </div>
    </div>`,
  );

  const refresh = () => void renderCheckout(host, route);
  $(host, '#release')!.addEventListener('click', () => {
    holds.release(hold.holdId);
    announce('Seats released.');
    location.hash = `#/seats/${venue.id}?event=${ev.id}`;
  });
  $(host, '#promo-form')!.addEventListener('submit', (e) => {
    e.preventDefault();
    draft.promo = $<HTMLInputElement>(host, '#promo')!.value.trim();
    refresh();
  });
  $$<HTMLInputElement>(host, '[name="method"]').forEach((r) => r.addEventListener('change', () => (draft.method = r.value as typeof draft.method)));
  $<HTMLInputElement>(host, '#split-n')!.addEventListener('change', (e) => {
    draft.split = Math.max(1, Math.min(hold.seatIds.length, Number((e.target as HTMLInputElement).value) || 1));
    refresh();
  });
  $(host, '#split-link')!.addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}#/split?venue=${venue.id}&total=${p.total}&n=${draft.split}`;
    try {
      await navigator.clipboard.writeText(url);
      $(host, '#split-out')!.textContent = 'Link copied. It shows the shares only (demo).';
    } catch {
      $(host, '#split-out')!.textContent = url;
    }
  });
  $(host, '#pay')!.addEventListener('click', () => {
    const live = holds.holdFor(venue.id, ev.id);
    if (!live) return refresh();
    const r0 = lv.ref(live.seatIds[0])!;
    const gate = nearestGate(lv, r0.section);
    const booking: Booking = {
      bookingId: `DEMO-BLR-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1e6)).padStart(6, '0')}`,
      userEmail: session.user!.email,
      stadiumId: venue.id,
      eventId: ev.id,
      seatIds: live.seatIds,
      seatCategory: lv.tickets.category(r0.section).label,
      state: 'SEATS_HELD',
      price: p,
      gate: gate?.displayName ?? 'Gate not mapped',
      createdAt: Date.now(),
      isSynthetic: true,
    };
    playback(booking, lv, () => {
      if (!holds.commit(live.holdId)) return refresh();
      booking.state = 'CONFIRMATION_SENT';
      saveBooking(booking);
      setPicks(venue.id, ev.id, []);
      draft.promo = '';
      draft.split = 1;
      location.hash = `#/booking/${booking.bookingId}`;
    });
  });
}

/* ---------- transaction playback ---------- */

const STEP_MS: Partial<Record<BookingState, number>> = {
  SEATS_HELD: 1000,
  PAYMENT_INITIATED: 1100,
  PAYMENT_AUTHORISED: 1300,
  PAYMENT_SUCCESS: 1000,
  TICKET_ISSUED: 1000,
  CONFIRMATION_SENT: 900,
};
const EVENTS: BookingEvent['type'][] = ['PAY', 'AUTHORISE', 'SUCCEED', 'ISSUE', 'CONFIRM'];

/** Mini plan of the booked seats' section with the seats highlighted. */
function miniMap(lv: LoadedVenue | null, ids: string[]): Raw {
  if (!lv) return html`<p class="x-muted">Seats ${ids.join(', ')}</p>`;
  const refs = ids.map((id) => lv.ref(id)).filter((r): r is NonNullable<typeof r> => !!r);
  if (!refs.length) return html``;
  const s = lv.model.sections[refs[0].section];
  const rows = s.rows.slice(Math.max(0, Math.min(...refs.map((r) => r.row)) - 3), Math.max(...refs.map((r) => r.row)) + 4);
  const first = s.rows.indexOf(rows[0]);
  const maxSeats = Math.max(...rows.map((r) => r.seats.length));
  const cell = 10;
  const rects = rows.flatMap((row, i) =>
    row.seats.map((_, k) => {
      const on = refs.some((r) => r.row === first + i && r.seat === k);
      return `<rect x="${k * cell}" y="${i * cell}" width="${cell - 2}" height="${cell - 2}" rx="2" class="${on ? 'x-mini__on' : 'x-mini__seat'}"/>`;
    }),
  );
  return html`<svg class="x-mini" viewBox="-2 -2 ${maxSeats * cell + 4} ${rows.length * cell + 4}" role="img" aria-label="Section ${s.id}: your seats highlighted">${raw(rects.join(''))}</svg>`;
}

/**
 * Calm, under-8-second playback of the demo booking states, with Skip. With reduced motion it
 * shows the finished state list straight away.
 */
export function playback(booking: Booking | Transaction, lv: LoadedVenue | null, done: () => void): void {
  const ids = 'seatIds' in booking ? booking.seatIds : booking.seats;
  const overlay = document.createElement('div');
  overlay.className = 'x-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'pb-title');
  const steps = FLOW.slice(1);
  overlay.innerHTML = html`
    <div class="x-playback">
      <h2 id="pb-title" class="x-h3">Demo booking in progress</h2>
      <p class="x-proto">Simulation: no money moves and no real ticket is created.</p>
      ${miniMap(lv, ids)}
      <p class="x-holdnote">${icon('clock')} Seats held for 10:00</p>
      <div class="x-progress" aria-hidden="true"><div class="x-progress__bar"></div></div>
      <ol class="x-steps">${steps.map((s) => html`<li data-step="${s}"><span class="x-steps__icon" aria-hidden="true"></span>${STATE_LABEL[s]}</li>`)}</ol>
      <p id="pb-live" class="sr-only" aria-live="polite"></p>
      <div class="x-actions"><button type="button" class="x-btn" id="pb-skip">Skip animation</button></div>
    </div>`.html;
  document.body.append(overlay);
  const skip = overlay.querySelector<HTMLButtonElement>('#pb-skip')!;
  skip.focus();
  const bar = overlay.querySelector<HTMLElement>('.x-progress__bar')!;
  let state: BookingState = 'SEATS_HELD';
  let finished = false;
  const timers: number[] = [];
  const mark = (s: BookingState) => {
    const i = steps.indexOf(s);
    overlay.querySelectorAll<HTMLLIElement>('[data-step]').forEach((li, k) => {
      li.classList.toggle('is-done', k <= i);
      li.classList.toggle('is-current', k === i + 1);
    });
    bar.style.width = `${((i + 1) / steps.length) * 100}%`;
    overlay.querySelector('#pb-live')!.textContent = STATE_LABEL[s];
  };
  const finish = () => {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    for (const e of EVENTS) state = transition(state, { type: e });
    mark(state);
    if ('state' in booking) booking.state = state;
    setTimeout(() => {
      overlay.remove();
      done();
    }, reducedMotion() ? 0 : 350);
  };
  skip.addEventListener('click', finish);
  overlay.addEventListener('keydown', (e) => e.key === 'Escape' && finish());
  if (reducedMotion()) return finish();
  mark(state);
  let t = STEP_MS.SEATS_HELD!;
  let planned: BookingState = state;
  for (const e of EVENTS) {
    planned = transition(planned, { type: e });
    timers.push(
      window.setTimeout(() => {
        state = transition(state, { type: e });
        mark(state);
        if (state === 'CONFIRMATION_SENT') timers.push(window.setTimeout(finish, 600));
      }, t),
    );
    t += STEP_MS[planned] ?? 1000;
  }
}

export const SAMPLE: Transaction = {
  transactionId: 'DEMO-BLR-2026-000184',
  city: 'Bengaluru',
  stadium: 'M. Chinnaswamy Stadium',
  event: 'Demo T20 Fixture',
  user: 'demo.user@example.com',
  seats: ['M-14', 'M-15'],
  seatCategory: 'Premium',
  currency: 'INR',
  ticketPrice: 1500,
  quantity: 2,
  subtotal: 3000,
  convenienceFee: 180,
  tax: 90,
  discount: 0,
  total: 3270,
  holdExpiresInSeconds: 600,
  paymentMethod: 'UPI (Demo)',
  status: 'TICKET_ISSUED',
  isSynthetic: true,
};

/* ---------- ticket + companion ---------- */

function icsFor(b: Booking, venueName: string, title: string, startsAt: string): string {
  const dt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const start = new Date(startsAt);
  const end = new Date(start.getTime() + 4 * 3600e3);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Stadium Seat View//Demo//EN', 'BEGIN:VEVENT', `UID:${b.bookingId}@demo`, `DTSTAMP:${dt(new Date())}`, `DTSTART:${dt(start)}`, `DTEND:${dt(end)}`, `SUMMARY:${title} (DEMO booking)`, `LOCATION:${venueName}`, `DESCRIPTION:Demo booking ${b.bookingId}. Seats ${b.seatIds.join(', ')}. Not a real ticket.`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}

export async function renderBooking(host: HTMLElement, route: Route): Promise<void> {
  const b = session.user ? bookingsFor(session.user.email).find((x) => x.bookingId === route.id) : null;
  if (!b) return void mount(host, html`<div class="x-empty"><h1 class="x-h2">Booking not found</h1><p>Bookings are kept in this browser for the signed-in account.</p><a class="x-btn" href="#/bookings">My bookings</a></div>`);
  const venue = stadiumById(b.stadiumId)!;
  const ev = eventsFor(venue.id).find((e) => e.id === b.eventId)!;
  const lv = await loadVenue(venue);
  const refs = b.seatIds.map((id) => lv.ref(id)).filter((r): r is NonNullable<typeof r> => !!r);
  const r0 = refs[0];
  const section = lv.model.sections[r0.section];
  const gate = lv.layout.gates.find((g) => g.displayName === b.gate) ?? nearestGate(lv, r0.section);
  const walk = gate ? walkFromGate(lv, gate, r0.section) : null;
  mount(
    host,
    html`
    <nav class="x-crumbs" aria-label="Breadcrumb"><a href="#/bookings">My bookings</a> › <span aria-current="page">${b.bookingId}</span></nav>
    <h1 class="x-h1">You're booked <span class="x-muted">(demo)</span></h1>
    <p class="x-proto" role="note">Demo ticket: no payment was taken and it will not get you into the stadium.</p>
    <div class="x-split x-split--checkout">
      <article class="x-ticket" aria-label="Demo ticket">
        <header><p class="x-eyebrow">${ev.title}</p><h2 class="x-h3">${venue.name}</h2><p>${fmtDate(ev.startsAt)}</p></header>
        <dl class="x-ticket__grid">
          <div><dt>Gate</dt><dd>${b.gate}</dd></div>
          <div><dt>Section</dt><dd>${section.id}</dd></div>
          <div><dt>Row</dt><dd>${[...new Set(refs.map((r) => lv.model.sections[r.section].rows[r.row].label ?? lv.model.sections[r.section].rows[r.row].n))].join(', ')}</dd></div>
          <div><dt>Seat${refs.length > 1 ? 's' : ''}</dt><dd>${refs.map((r) => lv.model.sections[r.section].rows[r.row].seats[r.seat][0]).join(', ')}</dd></div>
          <div><dt>Paid</dt><dd>${money(b.price.total)} (demo)</dd></div>
          <div><dt>Status</dt><dd>${STATE_LABEL[b.state]}</dd></div>
        </dl>
        <div class="x-ticket__code">${raw(ticketCodeSvg(b.bookingId))}<p class="x-muted">${b.bookingId}<br>Demo code: does not scan.</p></div>
        <div class="x-actions">
          <button type="button" class="x-btn" id="ics">Add to calendar</button>
          <button type="button" class="x-btn" id="share">Share booking</button>
        </div>
        <p id="share-out" class="x-hint" aria-live="polite"></p>
      </article>
      <section aria-labelledby="companion-title">
        <h2 id="companion-title" class="x-h2">Matchday companion</h2>
        <div class="x-card">
          <h3 class="x-h4">${icon('gate')} Getting to your seat</h3>
          ${walk && gate
            ? html`<ol class="x-list x-list--steps"><li>Enter at <strong>${gate.displayName}</strong>: ${gate.accessibility.toLowerCase()}.</li><li>Walk ${walk.way}, about ${walk.metres} m (${walk.minutes} min).</li><li>Take the stairs or ramp up to section <strong>${section.id}</strong>, ${lv.model.tierName(section.tier)} tier.</li></ol>`
            : html`<p>Gate not mapped.</p>`}
          <p class="x-demo">${badge('synthetic-demo')} Route worked out on the demo layout. Follow stadium signs on the day.</p>
          <a class="x-btn x-btn--sm" href="#/stadium/${venue.id}?tab=gates">Transport options</a>
        </div>
        ${nearestFacilityCards(lv, r0)}
      </section>
    </div>`,
  );
  $(host, '#ics')!.addEventListener('click', () => {
    const blob = new Blob([icsFor(b, venue.name, ev.title, ev.startsAt)], { type: 'text/calendar' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${b.bookingId}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $(host, '#share')!.addEventListener('click', async () => {
    const text = `Demo booking ${b.bookingId}: ${ev.title} at ${venue.name}, section ${section.id}. (Prototype, not a real ticket.)`;
    const out = $(host, '#share-out')!;
    try {
      if (navigator.share) await navigator.share({ title: 'Demo booking', text });
      else {
        await navigator.clipboard.writeText(text);
        out.textContent = 'Booking details copied.';
      }
    } catch {
      out.textContent = text;
    }
  });
}

export function renderBookings(host: HTMLElement): void {
  const list = bookingsFor(session.user!.email).sort((a, b) => b.createdAt - a.createdAt);
  mount(
    host,
    html`<h1 class="x-h1">My bookings</h1>
    <p class="x-muted">Demo bookings for ${session.user!.email}, kept in this browser.</p>
    ${list.length
      ? html`<ul class="x-list">${list.map((b) => {
          const v = stadiums.find((s) => s.id === b.stadiumId)!;
          const ev = eventsFor(v.id).find((e) => e.id === b.eventId);
          return html`<li class="x-card"><div class="x-row"><strong>${ev?.title ?? b.eventId}</strong> <span class="x-muted">${v.name}</span></div>
            <p>${b.seatIds.join(', ')} · ${money(b.price.total)} · ${STATE_LABEL[b.state]}</p><a class="x-btn x-btn--sm" href="#/booking/${b.bookingId}">Ticket & matchday guide</a></li>`;
        })}</ul>`
      : html`<div class="x-empty"><p>No bookings yet.</p><a class="x-btn x-btn--primary" href="#/city/bengaluru">Find a stadium</a></div>`}`,
  );
}

export function renderSplit(host: HTMLElement, route: Route): void {
  const total = Number(route.params.get('total')) || 0;
  const n = Number(route.params.get('n')) || 1;
  const v = stadiumById(route.params.get('venue') ?? '');
  mount(
    host,
    html`<div class="x-card x-narrow"><h1 class="x-h2">Split payment (demo)</h1>
      <p>${v ? v.name : 'Booking'}: total ${money(total)} split ${n} way${n > 1 ? 's' : ''}.</p>
      <ol class="x-list x-list--plain">${splitShares(total, n).map((s, i) => html`<li>Person ${i + 1}: ${money(s)}</li>`)}</ol>
      <p class="x-proto">This prototype cannot collect payments. In production each person would get their own payment request.</p></div>`,
  );
}

export function renderSamplePlayback(host: HTMLElement): void {
  const t = SAMPLE;
  mount(
    host,
    html`<div class="x-card x-narrow"><h1 class="x-h2">Sample transaction playback</h1>
      <p class="x-proto">Synthetic transaction ${t.transactionId}. No real payment or ticket.</p>
      <dl class="x-facts x-facts--tight">
        <div><dt>Stadium</dt><dd>${t.stadium}</dd></div><div><dt>Event</dt><dd>${t.event}</dd></div>
        <div><dt>Seats</dt><dd>${t.seats.join(', ')} (${t.seatCategory})</dd></div>
        <div><dt>Tickets</dt><dd>${t.quantity} × ${money(t.ticketPrice)} = ${money(t.subtotal)}</dd></div>
        <div><dt>Convenience fee</dt><dd>${money(t.convenienceFee)}</dd></div><div><dt>Taxes</dt><dd>${money(t.tax)}</dd></div>
        <div><dt>Discount</dt><dd>${money(t.discount)}</dd></div><div><dt>Total</dt><dd><strong>${money(t.total)}</strong></dd></div>
        <div><dt>Payment</dt><dd>${t.paymentMethod}</dd></div>
      </dl>
      <button type="button" class="x-btn x-btn--primary" id="play">Play the booking states</button>
      <p id="played" class="x-hint" aria-live="polite"></p></div>`,
  );
  $(host, '#play')!.addEventListener('click', () => playback({ ...t }, null, () => ($(host, '#played')!.textContent = 'Playback finished: ticket issued and confirmation sent (demo).')));
}
