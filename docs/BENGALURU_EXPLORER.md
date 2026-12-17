# City Explorer: Bengaluru

An additive upgrade to Stadium Seat View. A first-time visitor lands on a plain, readable city page (no WebGL needed), picks a stadium, compares seats and prices, previews the view from a seat in the existing 3D engine, and books with a clearly labelled demo payment.

The original 3D viewer is unchanged for every venue it already had, and every old link still works (see [Routes and the feature flag](#routes-and-the-feature-flag)).

## What is real and what is synthetic

| Data | Status | Where |
|---|---|---|
| Venue names, addresses, capacities, area (Chinnaswamy only), Cubbon Park metro anchor, Gate 4 (Chinnaswamy) | From the project's seed data set. Confidence copied from that set's own notes. **Nobody has re-verified them in the app**: `lastVerifiedAt` is `null` everywhere | `src/explorer/data/bengaluru.ts` |
| Bangalore Football Stadium capacity | **Not shown.** Sources disagree (40,000 vs 8,400); the UI says "Capacity under review" | same |
| Area for Kanteerava, Football Stadium, Hockey Stadium | **Not shown.** "Area data unavailable" | same |
| Map coordinates | Approximate, not surveyed. Used only for "distance from you" and the schematic; directions links use the address text | same |
| 3D models (bowl shape, stands, seat counts, rows, block numbers, rakes, roofs) | **Synthetic demo geometry** sized towards the sourced capacity. Not the real buildings | `src/config/venues/bengaluru.ts` |
| Gates on the model ("Demo Gate A…"), washrooms, food courts, first aid, accessible entrances, VIP chambers, car parks | **Synthetic**, worked out from the demo geometry, labelled "Demo layout — not verified" | `src/explorer/venueLayout.ts` |
| Food stalls, prices, queue times | **Synthetic.** Dish names are real Bengaluru/Indian dishes; stall names are made up | same |
| Distance to pitch, viewing angle, obstruction, shade | **Simulation** on the demo geometry | `seatInfo`, `bestValue` |
| Events | **Synthetic fixtures** ("Demo T20 Fixture"…) | `bengaluru.ts` |
| Ticket prices, availability, fees, taxes | **Synthetic.** INR, Premium ≈ ₹1,500. Fee 6% and tax 3% reproduce the brief's sample; they are **not** real GST rules | `src/explorer/pricing.ts` |
| Payment, ticket, QR code, confirmation | **Simulated.** No money moves; the code does not scan | `checkoutView.ts` |
| Transport: nearest stops other than Cubbon Park metro, walking times, live status | **Not given.** Shown as "Not verified" with an "Open in Maps" link. Nothing is labelled live | `transportFor()` |

### Verify before production

1. Each venue's address, coordinates (geocode from an official source), capacity (resolve the Football Stadium conflict) and area, then set `confidence` and `lastVerifiedAt`.
2. The real gate list and positions (only Chinnaswamy Gate 4 is named; its position isn't mapped).
3. Real seating plans (blocks, rows, seat numbers) to replace the demo configs, using the generator's `blocks`, `bands`, `rowLabels` and `seatNumbers` options.
4. Real facilities, food vendors, opening hours and accessibility, from the venue operators.
5. Nearest metro/bus/train stops, parking, and walking times, ideally from a transit feed.
6. Fee and GST rules; a real payment gateway; real seat inventory with server-side holds.
7. Email delivery for password resets and confirmations; a real database or identity provider.

## Page structure

```
index.html → src/entry.ts
  ├─ classic viewer (src/main.ts, three.js)        ?venue=… · #S-… seat links · ?explorer=0
  │    └─ explorer/bridge3d.ts                       Bengaluru venues only: back link, demo badge,
  │                                                   demo markers, embed mode, hand bookings to the explorer
  └─ City Explorer (src/explorer/app.ts, no three.js)  hash routes:
       #/city/bengaluru        City Explorer: search, use my location, list/map toggle, stadium cards
       #/stadium/:id           Stadium Overview: 3D view (iframe, lazy) / 2D map, legend, facts,
                               tabs Seats · Gates & Transport · Facilities · Food, detail card
       #/seats/:id             Seat Selection: filters, Best Value, 2D section map, seat grid,
                               seat card (distance, angle, obstruction), View from my seat, tray
       #/checkout/:id          protected: summary, 10:00 hold countdown, release, promo, split, pay
       #/booking/:bookingId    protected: demo ticket + Matchday Companion
       #/bookings              protected: booking history
       #/login #/signup #/forgot #/reset
       #/playback/sample       the brief's sample transaction DEMO-BLR-2026-000184
       #/split                 split-payment shares (demo link)
       #/data-quality          admin view of field confidence per venue
```

Component files (`src/explorer/`):

| File | Role |
|---|---|
| `model.ts` | Typed models: City, Stadium, Gate, TransportOption, Facility, FoodStall, Event, SeatSection, Seat, SeatHold, Booking, Transaction, User, `Sourced<T>`, `DataConfidence` |
| `data/bengaluru.ts` | Seed data with source and confidence per field; transport builder |
| `context.ts` | City registry, venue loader (seat model + tickets + layout, cached), session, holds, bookings |
| `venueLayout.ts` | Demo gates/facilities/food from the geometry; seat insight; Best Value |
| `pricing.ts` | Fees, taxes, promo, split shares, INR formatting |
| `booking.ts` | Booking state machine and `HoldRegistry` (10-minute holds) |
| `auth/` | `AuthProvider` interface, server provider, browser-demo provider, validation |
| `bridge3d.ts` | Glue to the 3D viewer, postMessage protocol for the embedded view |
| `ui/*` | Views; `shared.ts` has the router helpers, 2D venue map and iframe messaging; `theme.css` is Stadium Night-Lights |

### 3D scene

The existing engine (`src/main.ts`, `src/scene/*`) renders the Bengaluru venues from their configs: instanced seats with LOD, crowd on sold seats, roof, gates, concourse washrooms, car parks, orbit/zoom/first-person seat view. Added:

- `sport: 'hockey'`: blue turf, FIH markings (23 m lines, shooting circles, penalty spots) and hockey goals (`scene/pitch.ts`).
- `ticketing` in a config: currency and price scale (`generateTickets`), so these venues price in INR. Default venues stay in EUR and the committed `public/data` files don't change.
- Extra facility kinds (`food`, `firstaid`, `accessible`, `vip`) with a drawn fork-and-spoon icon, food coloured by price band, VIP chambers grouped into one marker, and `FacilityLayer.setKinds()` so each tab shows only its markers.
- Embed mode (`?embed=1`): stage only. The explorer sends `reset`, `view-seat`, `skip`, `facilities`, `reduce`; the viewer sends `ready`, `seat-viewed`, `seat-chosen`, `box-chosen`, `flying`. Same-origin only.
- Rendering stops while the tab is hidden; the intro is skipped in embed mode, with reduced motion, or with "Reduce 3D effects" (which also forces Low quality).

## Seat selection and checkout state machine

```
SEATS_SELECTED ─HOLD→ SEATS_HELD ─PAY→ PAYMENT_INITIATED ─AUTHORISE→ PAYMENT_AUTHORISED
      │                   │  └EXPIRE→ HOLD_EXPIRED   └EXPIRE→ HOLD_EXPIRED
      └RELEASE→ RELEASED  └RELEASE→ RELEASED
PAYMENT_AUTHORISED ─SUCCEED→ PAYMENT_SUCCESS ─ISSUE→ TICKET_ISSUED ─CONFIRM→ CONFIRMATION_SENT
```

`transition()` returns the same state for an event that doesn't apply. `HoldRegistry` holds up to 6 seats per event for 600 s, refuses duplicates and seats already booked in the session, releases automatically on expiry (the page re-renders when the countdown hits 0:00) or by hand, and commits a live hold only. It lives in `sessionStorage`: there is no shared inventory, so two browsers can book the same demo seat.

## Authentication

- **Server** (`server/index.mjs`, no dependencies): scrypt hashes with per-user salt, constant-time compare, same timing for unknown emails; HttpOnly SameSite=Lax session cookie (Secure behind HTTPS), 7-day expiry, rotated at login; per-IP and per-email rate limits; JSON-only, 10 KB cap, same-origin check on POST; generic login and forgot-password messages; reset tokens stored hashed, 30-minute expiry (logged to the console, since no mail provider is set up); a demo reviewer account that can't be signed into by password.
- **Browser demo** (static hosting): chosen automatically when `/api/health` doesn't answer. PBKDF2-SHA256 (210k) hashes in localStorage. The sign-in page says so. Not production auth.
- Guests can browse cities, stadiums and seats. `checkout`, `booking` and `bookings` require a session and return to where the user was after sign-in.
- Trade-off: sign-up must refuse an email that is already registered; it does so with a neutral message, and both rate limits apply to it.

## Accessibility and responsive behaviour

- Every icon sits beside text or has an accessible name; every colour state also has a glyph or pattern (✓ picked, hatched unavailable, ⏱ held, ♿, VIP border, ★ best value; section availability is in each section's label).
- Keyboard: skip link; focus moves to each page's heading; tabs use arrow keys; map sections and markers are focusable buttons (Enter/Space); seat grid: Enter previews, Space adds. Visible focus ring (#fde047).
- Live regions announce seat changes, location results and playback steps; the hold countdown is a `timer`.
- "Reduce 3D effects" and `prefers-reduced-motion`: no intro flight, Low quality, no shimmer, playback shows the result at once.
- 2D map and lists carry everything the 3D view shows; the 3D view loads only on wide screens with WebGL, or on request, and never blocks the page (the explorer bundle has no three.js).
- At most two overlays: the map's detail card and the playback dialog never coexist. The primary action ("Choose seats", the selection tray, Pay) is always on screen.
- Mobile-first: 16 px body, 44 px targets, single column below 1024 px, fixed selection tray with safe-area padding.
- Contrast: text and badge colours checked against the panel colour to WCAG AA.

## Routes and the feature flag

- Explorer is the default for `/`. `?explorer=0`, `?venue=<name>` and `#S-…` seat links open the classic viewer exactly as before.
- Build with `VITE_CITY_EXPLORER=off` to ship without the explorer.

## Running

```bash
npm install
npm run dev                        # explorer + viewer, browser-demo auth
npm run build && node server/index.mjs   # http://localhost:8080 with server auth
```

To use server auth on Render, the service must be a **web service** (`render.yaml`): build `npm ci && npm run build`, start `node server/index.mjs`. As a static site everything works, with browser-demo auth.

## Test checklist

- [ ] **Login**: sign up with a weak password → inline error; valid sign-up → signed in; sign out; wrong password and unknown email give the same message; "Forgot password" gives the same message for any email; demo account works; password Show/Hide toggles.
- [ ] **Stadium selection**: `/` shows four Bengaluru stadiums with addresses; Football Stadium says "Capacity under review"; Map toggle shows the schematic; "Use my location" adds approximate distances (or a clear message if refused).
- [ ] **Seat selection**: open a section on the 2D map; seats show row and number; filters (budget, section, VIP, accessible, shade, Best value) narrow the grid; Best value lists 5 seats; "View from my seat" flies the 3D view in, with "Skip animation"; without WebGL a simulation notice appears.
- [ ] **Seat hold**: as a guest, "Sign in to book" → sign in → back to seats; hold → checkout shows 10:00 counting down; "Release seats" returns to seats; a 7th seat is refused; a seat booked earlier in the session shows unavailable.
- [ ] **Demo payment**: totals = tickets + 6% fee + 3% tax − discount; DEMO10 takes 10% off; split shows shares that add up; Pay shows the playback (< 8 s, Skip works, Esc works).
- [ ] **Ticket issuance**: ticket shows stadium, gate, section, row, seats, date, demo code; Add to calendar downloads an .ics; Share copies or shares; My bookings lists it.
- [ ] **Transport panel**: metro, bus, train, auto/taxi, car, bike, walking each with stop (or "Not verified"), walking time, route, Open in Maps, accessibility, "Estimated".
- [ ] **Facility panel**: washrooms, food courts, first aid, accessible entrances, VIP chambers listed and on the 2D map (keyboard-openable detail card) and in the 3D view; Food tab filters by diet, near my seat, familiar cuisine.
- [ ] **Mobile layout** (390 × 844): no horizontal scroll except the seat grid; tray stays visible; 2D map by default; Reduce 3D effects on → no intro, Low quality.
- [ ] **Old routes**: `?venue=st-james-park`, `?explorer=0#S-214-R12-N07`, venue picker all behave as before.
