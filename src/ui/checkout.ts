import type { SeatRef, Stadium } from '../data/loadData';
import { wordsFor } from '../data/sport';
import { bookingRef, formatHold, HOLD_MS, quote, ticketCodeSvg, type Item, type Order, type Quote } from '../data/orders';
import type { Tickets } from '../data/tickets';
import type { VipBoxes } from '../data/vipBoxes';
import type { Actions } from '../state/actions';
import type { AppState, AppStore } from '../state/store';
import { escapeHtml, sectionArea, seatNumbers } from './labels';

type Step = 'review' | 'details' | 'pay' | 'processing' | 'done';
const STEPS: Array<[Step, string]> = [
  ['review', 'Review'],
  ['details', 'Your details'],
  ['pay', 'Payment'],
];
/** How long the pretend payment takes to "confirm". */
const PROCESSING_MS = 1600;

export interface CheckoutDeps {
  stadium: Stadium;
  tickets: Tickets;
  vip: VipBoxes;
  store: AppStore;
  actions: Actions;
  /** Called once a booking is paid for: mark the seat or box sold and repaint. */
  onPurchased(order: Order): void;
}

export const seatLabel = (stadium: Stadium, ref: SeatRef) => {
  const n = seatNumbers(stadium, ref);
  return `Section ${n.section} · Row ${n.row} · Seat ${n.seat}`;
};

/** The seat or box the user is holding, if any. */
export function heldItem(s: AppState, vip: VipBoxes): Item | null {
  if (s.chosenBox != null) return { kind: 'box', box: vip.boxes[s.chosenBox] };
  if (s.chosenSeat) return { kind: 'seat', seat: s.chosenSeat };
  return null;
}

/**
 * Holds the chosen seat or box for HOLD_MS from when it is chosen, and lets it go (with a notice)
 * when the time runs out before it is paid for.
 */
function connectHold(store: AppStore, isPaying: () => boolean): void {
  store.subscribe((s, p) => {
    if (s.chosenSeat === p.chosenSeat && s.chosenBox === p.chosenBox) return;
    const holding = s.chosenSeat != null || s.chosenBox != null;
    store.set({ holdUntil: holding ? performance.now() + HOLD_MS : null });
  });
  window.setInterval(() => {
    const s = store.get();
    if (s.holdUntil == null || performance.now() < s.holdUntil || isPaying()) return;
    store.set({
      chosenSeat: null,
      chosenBox: null,
      holdUntil: null,
      checkoutOpen: false,
      notice: { text: 'Your hold ran out and the seat was released. Choose it again to book.', at: performance.now() },
    });
  }, 1000);
}

/**
 * Checkout in a modal dialog: review the seat or box and the price, enter the ticket holder's name
 * and email, pay (a demo: no card details are asked for and nothing is charged), then get a
 * mobile-style ticket with a booking reference.
 */
export function mountCheckout(deps: CheckoutDeps): void {
  const { stadium, tickets, vip, store, actions } = deps;
  const dialog = document.createElement('dialog');
  dialog.className = 'checkout';
  dialog.setAttribute('aria-labelledby', 'checkout-h');
  document.getElementById('app')!.append(dialog);

  let step: Step = 'review';
  let name = '';
  let email = '';
  let method: Order['method'] = 'card';
  let order: Order | null = null;
  let item: Item | null = null;
  let q: Quote | null = null;

  connectHold(store, () => step === 'processing');

  const money = (n: number) => (n === 0 ? 'Free' : tickets.format(n));

  const steps = () => {
    const at = STEPS.findIndex(([id]) => id === step);
    return `<ol class="checkout-steps">${STEPS.map(
      ([, label], i) =>
        `<li class="${i < at ? 'is-done' : i === at ? 'is-current' : ''}"${i === at ? ' aria-current="step"' : ''}>${i + 1}. ${label}</li>`,
    ).join('')}</ol>`;
  };

  const summary = (quote: Quote, compact = false) => `
    <div class="checkout-item">
      <p class="checkout-title">${item?.kind === 'box' ? '<span class="vip-badge">★ VIP</span> ' : ''}${escapeHtml(quote.title)}</p>
      <p class="muted">${escapeHtml(quote.place)}</p>
      ${
        compact
          ? ''
          : `<dl class="checkout-lines">${quote.lines
              .map((l) => `<div class="stat-row"><dt>${escapeHtml(l.label)}</dt><dd>${money(l.amount)}</dd></div>`)
              .join('')}</dl>`
      }
      <div class="stat-row checkout-total"><dt>Total</dt><dd>${tickets.format(quote.total)}</dd></div>
    </div>`;

  const holdLine = () => {
    const until = store.get().holdUntil;
    return until == null ? '' : `<p class="checkout-hold" id="checkout-hold">Held for you for <b>${formatHold(until - performance.now())}</b></p>`;
  };

  const body = (): string => {
    if (step === 'done' && order) return ticketView(order);
    if (!q || !item) return '';
    if (step === 'review') {
      const where =
        item.kind === 'box'
          ? sectionArea(stadium, stadium.sections[item.box.section])
          : sectionArea(stadium, stadium.sections[item.seat.section]);
      return `${steps()}${holdLine()}${summary(q)}
        <p class="muted checkout-note">${escapeHtml(where)}. ${
          item.kind === 'box' ? 'The whole box is yours: dinner, drinks and lounge access included.' : 'One ticket, for one person.'
        }</p>
        <div class="checkout-actions">
          <button type="button" class="btn" data-co="close">Keep looking</button>
          <button type="button" class="btn btn-primary" data-co="to-details">Continue</button>
        </div>`;
    }
    if (step === 'details') {
      return `${steps()}${holdLine()}
        <form class="checkout-form" id="checkout-details" novalidate>
          <div class="field">
            <label for="co-name">${item.kind === 'box' ? 'Name for the booking' : 'Ticket holder'}</label>
            <input id="co-name" name="name" autocomplete="name" required minlength="2" value="${escapeHtml(name)}" />
          </div>
          <div class="field">
            <label for="co-email">Email</label>
            <input id="co-email" name="email" type="email" autocomplete="email" required value="${escapeHtml(email)}" />
            <p class="muted field-note">Used only on this page: nothing is sent or stored.</p>
          </div>
          <p class="checkout-error" id="co-error" role="alert" hidden></p>
          <div class="checkout-actions">
            <button type="button" class="btn" data-co="to-review">Back</button>
            <button type="submit" class="btn btn-primary">Continue to payment</button>
          </div>
        </form>`;
    }
    if (step === 'pay') {
      const opt = (id: Order['method'], label: string, note: string) => `
        <label class="pay-option">
          <input type="radio" name="method" value="${id}" ${method === id ? 'checked' : ''} />
          <span><b>${label}</b><span class="muted">${note}</span></span>
        </label>`;
      return `${steps()}${holdLine()}${summary(q, true)}
        <fieldset class="pay-methods">
          <legend>Pay with</legend>
          ${opt('card', 'Demo card', 'Visa ending 4242 · test only')}
          ${opt('wallet', 'Demo wallet', 'One-tap pay · test only')}
        </fieldset>
        <p class="demo-note" role="note"><b>Demo checkout.</b> No card details are asked for and nothing is charged.</p>
        <div class="checkout-actions">
          <button type="button" class="btn" data-co="to-details">Back</button>
          <button type="button" class="btn btn-primary" data-co="pay">Pay ${tickets.format(q.total)}</button>
        </div>`;
    }
    return `<div class="checkout-processing" role="status">
        <div class="spinner" aria-hidden="true"></div>
        <p>Confirming your booking…</p>
      </div>`;
  };

  const ticketView = (o: Order) => {
    const box = o.item.kind === 'box' ? o.item.box : null;
    const facts = box
      ? `<div><dt>Box</dt><dd>${box.index + 1}</dd></div><div><dt>Guests</dt><dd>${box.guests}</dd></div>`
      : (() => {
          const n = seatNumbers(stadium, (o.item as { seat: SeatRef }).seat);
          return `<div><dt>Section</dt><dd>${escapeHtml(n.section)}</dd></div><div><dt>Row</dt><dd>${escapeHtml(n.row)}</dd></div><div><dt>Seat</dt><dd>${n.seat}</dd></div>`;
        })();
    return `
      <p class="checkout-success" role="status"><span aria-hidden="true">✓</span> Booking confirmed</p>
      <article class="ticket${box ? ' ticket-vip' : ''}" aria-label="Your ticket">
        <header class="ticket-head">
          <span>${escapeHtml(stadium.data.name)}</span>
          <span>${box ? '★ VIP hospitality' : escapeHtml(wordsFor(stadium.data).ticket)}</span>
        </header>
        <p class="ticket-holder">${escapeHtml(o.name)}</p>
        <dl class="ticket-facts">${facts}</dl>
        <div class="ticket-code">${ticketCodeSvg(o.ref)}</div>
        <p class="ticket-ref"><code>${o.ref}</code></p>
        <p class="ticket-demo">Demo ticket: not valid for entry</p>
      </article>
      <p class="muted checkout-note">Paid ${tickets.format(o.quote.total)} with the ${o.method === 'card' ? 'demo card' : 'demo wallet'}. A real checkout would email this to ${escapeHtml(o.email)}.</p>
      <div class="checkout-actions">
        <button type="button" class="btn" data-co="view-order">View from ${box ? 'the box' : 'your seat'}</button>
        <button type="button" class="btn" data-co="food">Order food</button>
        <button type="button" class="btn btn-primary" data-co="close">Done</button>
      </div>`;
  };

  const heading = () => (step === 'done' ? 'Your ticket' : 'Checkout');

  const render = () => {
    dialog.innerHTML = `
      <div class="checkout-head">
        <h2 id="checkout-h">${heading()}</h2>
        <button type="button" class="btn btn-icon checkout-close" data-co="close" aria-label="Close checkout">✕</button>
      </div>
      <div class="checkout-body">${body()}</div>`;
    const first = dialog.querySelector<HTMLElement>('input:not([type=radio]), input:checked, .btn-primary');
    first?.focus({ preventScroll: true });
  };

  const go = (next: Step) => {
    step = next;
    render();
  };

  const open = () => {
    item = heldItem(store.get(), vip);
    if (!item) return store.set({ checkoutOpen: false });
    q = quote(item, tickets, (ref) => seatLabel(stadium, ref));
    order = null;
    step = 'review';
    // Open first: showModal moves focus to the first button (Close), and render then puts it on
    // the step's main control.
    if (!dialog.open) dialog.showModal();
    render();
  };

  const close = () => {
    if (step === 'processing') return;
    if (dialog.open) dialog.close();
    if (store.get().checkoutOpen) store.set({ checkoutOpen: false });
  };

  const pay = () => {
    if (!item || !q) return;
    go('processing');
    const paid = { item, quote: q };
    window.setTimeout(() => {
      order = { ref: bookingRef(), ...paid, name: name.trim(), email: email.trim(), method, placedAt: Date.now() };
      deps.onPurchased(order);
      go('done');
    }, PROCESSING_MS);
  };

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) return close(); // backdrop
    const btn = (e.target as Element).closest<HTMLElement>('[data-co]');
    if (!btn) return;
    switch (btn.dataset.co) {
      case 'close':
        return close();
      case 'to-review':
        return go('review');
      case 'to-details':
        return go('details');
      case 'pay':
        return pay();
      case 'food': {
        const i = order ? store.get().orders.indexOf(order) : -1;
        close();
        if (i >= 0) store.set({ foodFor: i });
        return;
      }
      case 'view-order': {
        const o = order;
        close();
        if (o) actions.viewSeat(o.item.kind === 'box' ? o.item.box.view : o.item.seat);
        return;
      }
    }
  });

  dialog.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === 'name') name = t.value;
    else if (t.name === 'email') email = t.value;
    else if (t.name === 'method') method = t.value as Order['method'];
  });

  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const error = form.querySelector<HTMLElement>('#co-error')!;
    const bad = [...form.querySelectorAll<HTMLInputElement>('input')].find((i) => !i.checkValidity() || !i.value.trim());
    if (bad) {
      error.textContent = bad.name === 'email' ? 'Enter an email address, like name@example.com.' : 'Enter the name the ticket is for.';
      error.hidden = false;
      bad.setAttribute('aria-invalid', 'true');
      bad.focus();
      return;
    }
    go('pay');
  });

  // Keys pressed in the dialog are for the dialog: Esc closes it rather than leaving the seat
  // view, and arrows or letters must not move the camera behind it.
  dialog.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  });
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });

  store.subscribe((s, p) => {
    if (s.checkoutOpen && !p.checkoutOpen) open();
    else if (!s.checkoutOpen && p.checkoutOpen && dialog.open) dialog.close();
    // The hold ran out or the seat was removed while checking out (not after paying).
    if (dialog.open && step !== 'done' && step !== 'processing' && !heldItem(s, vip)) close();
  });

  window.setInterval(() => {
    const el = dialog.open ? dialog.querySelector('#checkout-hold b') : null;
    const until = store.get().holdUntil;
    if (el && until != null) el.textContent = formatHold(until - performance.now());
  }, 1000);
}
