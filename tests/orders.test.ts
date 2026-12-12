import { describe, expect, it } from 'vitest';
import { bookingRef, formatHold, quote, SEAT_FEE, ticketCodeSvg } from '../src/data/orders';
import type { Tickets } from '../src/data/tickets';
import type { VipBox } from '../src/data/vipBoxes';

const tickets = {
  price: () => 70,
  category: () => ({ id: 'C', label: 'Standard' }),
  format: (n: number) => `€${n}`,
} as unknown as Tickets;

describe('orders', () => {
  it('quotes a seat with its booking fee', () => {
    const q = quote({ kind: 'seat', seat: { section: 0, row: 0, seat: 0 } }, tickets, () => 'Section 1 · Row 1 · Seat 1');
    expect(q.total).toBe(70 + SEAT_FEE);
    expect(q.title).toBe('Standard ticket');
    expect(q.lines.map((l) => l.amount)).toEqual([70, SEAT_FEE]);
  });

  it('quotes a VIP box as the whole box, with no fee', () => {
    const box = { name: 'Box 2', guests: 14, pricePerGuest: 490 } as VipBox;
    const q = quote({ kind: 'box', box }, tickets, () => '');
    expect(q.total).toBe(14 * 490);
    expect(q.lines[1].amount).toBe(0);
  });

  it('formats the time left on a hold', () => {
    expect(formatHold(600_000)).toBe('10:00');
    expect(formatHold(65_000)).toBe('1:05');
    expect(formatHold(-5)).toBe('0:00');
  });

  it('makes readable booking references', () => {
    const ref = bookingRef();
    expect(ref).toMatch(/^SSV-[A-HJ-NP-Z2-9]{6}$/);
  });

  it('draws the same ticket code for the same reference', () => {
    expect(ticketCodeSvg('SSV-ABC234')).toBe(ticketCodeSvg('SSV-ABC234'));
    expect(ticketCodeSvg('SSV-ABC234')).not.toBe(ticketCodeSvg('SSV-ABC235'));
  });
});
