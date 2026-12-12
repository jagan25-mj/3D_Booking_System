import { deliveryTimes, DELIVERY_FEE, foodRef, foodTotal, MAX_QTY, menuFor, type FoodOrder, type MenuItem } from '../data/food';
import type { Stadium } from '../data/loadData';
import { sportOf } from '../data/sport';
import type { Tickets } from '../data/tickets';
import type { AppStore } from '../state/store';
import { escapeHtml } from './labels';

type Step = 'menu' | 'pay' | 'processing' | 'done';
/** How long the pretend payment takes to "confirm". */
const PROCESSING_MS = 1200;

/**
 * Food and drink brought to the seat of one of the session's bookings, in a modal dialog: pick
 * from the menu, choose when it comes, pay (a demo, like the ticket checkout) and get an order
 * reference. Opened by setting `foodFor` in the store to the booking's index.
 */
export function mountFoodOrder(stadium: Stadium, tickets: Tickets, store: AppStore): void {
  const sport = sportOf(stadium.data);
  const menu = menuFor(sport);
  const times = deliveryTimes(sport);
  const dialog = document.createElement('dialog');
  dialog.className = 'checkout food-order';
  dialog.setAttribute('aria-labelledby', 'food-h');
  document.getElementById('app')!.append(dialog);

  let step: Step = 'menu';
  let qty = new Map<string, number>();
  let when = times[0];
  let placed: FoodOrder | null = null;

  const money = (n: number) => tickets.format(n);
  const lines = () => menu.filter((m) => (qty.get(m.id) ?? 0) > 0).map((item) => ({ item, qty: qty.get(item.id)! }));
  const booking = () => {
    const i = store.get().foodFor;
    return i == null ? null : store.get().orders[i] ?? null;
  };
  const deliverTo = () => {
    const b = booking();
    return !b ? '' : b.item.kind === 'box' ? b.quote.title : b.quote.place;
  };

  const row = (m: MenuItem) => {
    const n = qty.get(m.id) ?? 0;
    return `<li class="menu-item">
      <span class="menu-text"><b>${escapeHtml(m.name)}</b><span class="muted">${escapeHtml(m.note)}</span></span>
      <span class="menu-price">${money(m.price)}</span>
      <span class="qty" role="group" aria-label="${escapeHtml(m.name)} quantity">
        <button type="button" class="btn btn-step" data-fo="minus" data-id="${m.id}" aria-label="One fewer ${escapeHtml(m.name)}" ${n === 0 ? 'disabled' : ''}>−</button>
        <output aria-live="polite">${n}</output>
        <button type="button" class="btn btn-step" data-fo="plus" data-id="${m.id}" aria-label="One more ${escapeHtml(m.name)}" ${n >= MAX_QTY ? 'disabled' : ''}>+</button>
      </span>
    </li>`;
  };

  const totals = () => {
    const ls = lines();
    const items = ls.reduce((s, l) => s + l.item.price * l.qty, 0);
    return `<dl class="checkout-lines">
        <div class="stat-row"><dt>Items (${ls.reduce((s, l) => s + l.qty, 0)})</dt><dd>${money(items)}</dd></div>
        <div class="stat-row"><dt>Delivery to your seat</dt><dd>${items ? money(DELIVERY_FEE) : '–'}</dd></div>
      </dl>
      <div class="stat-row checkout-total"><dt>Total</dt><dd>${money(foodTotal(ls))}</dd></div>`;
  };

  const body = (): string => {
    if (step === 'menu') {
      const group = (g: MenuItem['group']) =>
        `<h3 class="menu-group">${g}</h3><ul class="menu-list">${menu.filter((m) => m.group === g).map(row).join('')}</ul>`;
      const empty = lines().length === 0;
      return `<p class="muted food-to">Brought to <b>${escapeHtml(deliverTo())}</b></p>
        ${group('Food')}${group('Drinks')}
        <div class="field">
          <label for="fo-when">When</label>
          <select id="fo-when" name="when">${times.map((t) => `<option${t === when ? ' selected' : ''}>${escapeHtml(t)}</option>`).join('')}</select>
        </div>
        ${totals()}
        <div class="checkout-actions">
          <button type="button" class="btn" data-fo="close">Cancel</button>
          <button type="button" class="btn btn-primary" data-fo="to-pay" ${empty ? 'disabled' : ''}>${empty ? 'Add something to order' : 'Continue'}</button>
        </div>`;
    }
    if (step === 'pay') {
      const ls = lines();
      return `<p class="muted food-to">Brought to <b>${escapeHtml(deliverTo())}</b> · ${escapeHtml(when)}</p>
        <ul class="food-summary">${ls.map((l) => `<li><span>${l.qty} × ${escapeHtml(l.item.name)}</span><span>${money(l.item.price * l.qty)}</span></li>`).join('')}</ul>
        ${totals()}
        <p class="demo-note" role="note"><b>Demo order.</b> Paid with the demo card: no card details are asked for and nothing is charged.</p>
        <div class="checkout-actions">
          <button type="button" class="btn" data-fo="to-menu">Back</button>
          <button type="button" class="btn btn-primary" data-fo="pay">Pay ${money(foodTotal(ls))}</button>
        </div>`;
    }
    if (step === 'processing') {
      return `<div class="checkout-processing" role="status"><div class="spinner" aria-hidden="true"></div><p>Sending your order to the kitchen…</p></div>`;
    }
    const o = placed!;
    return `<p class="checkout-success" role="status"><span aria-hidden="true">✓</span> Order placed</p>
      <div class="checkout-item">
        <p class="checkout-title">${escapeHtml(deliverTo())}</p>
        <p class="muted">${escapeHtml(o.when)} · order <code>${o.ref}</code></p>
        <ul class="food-summary">${o.lines.map((l) => `<li><span>${l.qty} × ${escapeHtml(l.item.name)}</span><span>${money(l.item.price * l.qty)}</span></li>`).join('')}</ul>
        <div class="stat-row checkout-total"><dt>Paid</dt><dd>${money(o.total)}</dd></div>
      </div>
      <p class="muted checkout-note">A steward brings it to your seat. Show the order number when it arrives.</p>
      <div class="checkout-actions">
        <button type="button" class="btn btn-primary" data-fo="close">Done</button>
      </div>`;
  };

  const render = (focus = true) => {
    dialog.innerHTML = `
      <div class="checkout-head">
        <h2 id="food-h">${step === 'done' ? 'Food on its way' : 'Order food to your seat'}</h2>
        <button type="button" class="btn btn-icon checkout-close" data-fo="close" aria-label="Close food order">✕</button>
      </div>
      <div class="checkout-body">${body()}</div>`;
    if (focus) dialog.querySelector<HTMLElement>('.btn-primary:not([disabled]), .btn-step:not([disabled])')?.focus({ preventScroll: true });
  };

  const open = () => {
    if (!booking()) return store.set({ foodFor: null });
    step = 'menu';
    qty = new Map();
    when = times[0];
    placed = null;
    if (!dialog.open) dialog.showModal();
    render();
  };

  const close = () => {
    if (step === 'processing') return;
    if (dialog.open) dialog.close();
    if (store.get().foodFor != null) store.set({ foodFor: null });
  };

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) return close();
    const btn = (e.target as Element).closest<HTMLElement>('[data-fo]');
    if (!btn) return;
    const id = btn.dataset.id ?? '';
    switch (btn.dataset.fo) {
      case 'close':
        return close();
      case 'plus':
      case 'minus': {
        const n = (qty.get(id) ?? 0) + (btn.dataset.fo === 'plus' ? 1 : -1);
        qty.set(id, Math.max(0, Math.min(MAX_QTY, n)));
        render(false);
        // Keep focus on the same button so it can be pressed again.
        dialog.querySelector<HTMLElement>(`[data-fo="${btn.dataset.fo}"][data-id="${id}"]:not([disabled])`)?.focus({ preventScroll: true });
        return;
      }
      case 'to-pay':
        step = 'pay';
        return render();
      case 'to-menu':
        step = 'menu';
        return render();
      case 'pay': {
        const i = store.get().foodFor;
        const ls = lines();
        if (i == null || !ls.length) return;
        step = 'processing';
        render();
        window.setTimeout(() => {
          placed = { ref: foodRef(), booking: i, lines: ls, when, total: foodTotal(ls), placedAt: Date.now() };
          store.set({ food: [...store.get().food, placed] });
          step = 'done';
          render();
        }, PROCESSING_MS);
        return;
      }
    }
  });

  dialog.addEventListener('change', (e) => {
    const t = e.target as HTMLSelectElement;
    if (t.name === 'when') when = t.value;
  });

  dialog.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  });

  store.subscribe((s, p) => {
    if (s.foodFor === p.foodFor) return;
    if (s.foodFor != null) open();
    else if (dialog.open) close();
  });
}
