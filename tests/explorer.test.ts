import { describe, expect, it } from 'vitest';
import { canTransition, FLOW, formatCountdown, HOLD_SECONDS, HoldRegistry, MAX_SEATS, transition } from '../src/explorer/booking';
import { events, sourcedGates, stadiums, transportFor } from '../src/explorer/data/bengaluru';
import { priceBreakdown, splitShares } from '../src/explorer/pricing';
import { stadiumConfigs } from '../src/config/index';
import { generateStadium } from '../src/data/generateStadium';
import { generateTickets } from '../src/data/generateTickets';

describe('booking state machine', () => {
  it('walks the happy path in order', () => {
    const events = ['HOLD', 'PAY', 'AUTHORISE', 'SUCCEED', 'ISSUE', 'CONFIRM'] as const;
    let s = FLOW[0];
    events.forEach((type, i) => {
      s = transition(s, { type });
      expect(s).toBe(FLOW[i + 1]);
    });
  });
  it('refuses out-of-order steps', () => {
    expect(canTransition('SEATS_SELECTED', { type: 'PAY' })).toBe(false);
    expect(canTransition('PAYMENT_SUCCESS', { type: 'RELEASE' })).toBe(false);
    expect(transition('SEATS_HELD', { type: 'EXPIRE' })).toBe('HOLD_EXPIRED');
  });
});

describe('seat holds', () => {
  const clock = { t: 1_000_000 };
  const make = () => new HoldRegistry(undefined, () => clock.t);
  it('holds for 10 minutes then releases on its own', () => {
    const r = make();
    const res = r.hold('chinnaswamy', 'demo-t20', ['A', 'B']);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(r.secondsLeft(res.hold)).toBe(HOLD_SECONDS);
    clock.t += HOLD_SECONDS * 1000;
    expect(r.holdFor('chinnaswamy', 'demo-t20')).toBeNull();
    expect(r.commit(res.hold.holdId)).toBe(false);
  });
  it('refuses duplicates, too many seats and seats already booked', () => {
    const r = make();
    expect(r.hold('x', 'e', ['A', 'A']).ok).toBe(false);
    expect(r.hold('x', 'e', Array.from({ length: MAX_SEATS + 1 }, (_, i) => `S${i}`)).ok).toBe(false);
    const h = r.hold('x', 'e', ['A']);
    expect(h.ok && r.commit(h.hold.holdId)).toBe(true);
    expect(r.hold('x', 'e', ['A']).ok).toBe(false);
    expect(r.isSold('x', 'e', 'A')).toBe(true);
  });
  it('can be released by hand', () => {
    const r = make();
    const h = r.hold('x', 'e', ['B']);
    if (!h.ok) throw new Error('hold failed');
    r.release(h.hold.holdId);
    expect(r.holdFor('x', 'e')).toBeNull();
  });
  it('formats the countdown', () => expect(formatCountdown(600)).toBe('10:00'));
});

describe('pricing', () => {
  it('reproduces the sample transaction', () => {
    const p = priceBreakdown([
      { seatId: 'M-14', label: 'Premium', price: 1500 },
      { seatId: 'M-15', label: 'Premium', price: 1500 },
    ]);
    expect([p.subtotal, p.convenienceFee, p.tax, p.discount, p.total]).toEqual([3000, 180, 90, 0, 3270]);
  });
  it('applies a demo code and flags a bad one', () => {
    expect(priceBreakdown([{ seatId: 'a', label: 'x', price: 1000 }], 'INR', 'demo10').discount).toBe(100);
    expect(priceBreakdown([{ seatId: 'a', label: 'x', price: 1000 }], 'INR', 'NOPE').notes.join(' ')).toMatch(/not valid/);
  });
  it('splits a total into shares that add up', () => {
    const s = splitShares(3270, 4);
    expect(s.reduce((a, b) => a + b, 0)).toBe(3270);
    expect(Math.max(...s) - Math.min(...s)).toBeLessThanOrEqual(1);
  });
});

describe('Bengaluru seed data', () => {
  it('has the four seeded venues with addresses and a 3D model each', () => {
    expect(stadiums.map((s) => s.name)).toEqual(['M. Chinnaswamy Stadium', 'Sree Kanteerava Stadium', 'Bangalore Football Stadium', 'Bangalore Hockey Stadium']);
    for (const s of stadiums) {
      expect(s.address.value).toBeTruthy();
      expect(stadiumConfigs[s.modelId]).toBeTruthy();
    }
  });
  it('never fills a missing or disputed field with a number', () => {
    const fb = stadiums.find((s) => s.id === 'football-stadium')!;
    expect(fb.capacity.value).toBeNull();
    expect(fb.capacityNote).toMatch(/under review/);
    for (const id of ['kanteerava', 'football-stadium', 'hockey-stadium']) expect(stadiums.find((s) => s.id === id)!.area.value).toBeNull();
    // Nothing claims to have been re-verified by the app.
    expect(stadiums.every((s) => s.lastVerifiedAt === null)).toBe(true);
  });
  it('only names a transport stop the source set gives', () => {
    const named = stadiums.flatMap((s) => transportFor(s).filter((t) => t.nearestStop.value).map((t) => `${s.id}:${t.nearestStop.value}`));
    expect(named).toEqual(['chinnaswamy:Cubbon Park Metro Station']);
    for (const s of stadiums) expect(transportFor(s).map((t) => t.mode)).toEqual(['metro', 'bus', 'train', 'auto-taxi', 'car', 'bike', 'walking']);
  });
  it('labels every event as synthetic and keeps the sourced gate list', () => {
    expect(events.every((e) => e.isSynthetic)).toBe(true);
    expect(sourcedGates.chinnaswamy[0].name).toBe('Gate 4');
  });
  it('prices the Bengaluru models in rupees with Premium at ₹1,500', () => {
    const c = stadiumConfigs['blr-chinnaswamy'];
    const t = generateTickets(generateStadium(c), 2026, c.ticketing);
    expect(t.currency).toBe('INR');
    expect(t.categories.find((x) => x.label === 'Premium')!.price).toBe(1500);
  });
  it('leaves the default venue in euros', () => {
    expect(generateTickets(generateStadium(stadiumConfigs.default)).currency).toBe('EUR');
  });
});
