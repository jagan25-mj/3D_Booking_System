# Upgrade plan: from seat viewer to global stadium platform

Audit of the live site (https://threed-booking-system.onrender.com, built from this repo's `main` as a Render static site), what this upgrade adds, and what is left, phase by phase.

## 1. What the app had (all kept, unchanged)

The Three.js seat-view engine, now served at `/stadium-3d.html` (`?venue=<id>`):

- Procedural, config-driven stadium generator: football bowl (3 tiers, 54,244 seats), four-stand ground, St James' Park (real layout), cricket ground, basketball arena, F1 grandstand
- Sightline-correct seat rows, orbit → section → seat fly-in, first-person view from any seat, field of view, look-around, adjacent-seat stepping, shareable seat links (`#S-214-R12-N07`)
- Four price zones, sold seats, price filters; VIP boxes sold whole
- Demo checkout: 10-minute seat hold, ticket holder details, demo payment, mobile ticket with a booking reference (QR-style, does not scan)
- Facilities from the building model: gates, exits, washrooms, car parks with distances from your seat
- Food ordering to your seat for a booking (demo)
- Day/evening lighting, crowd on sold seats, quality switch, intro fly-in, desktop and phone layouts
- 188 Vitest tests, WebKit and Firefox smoke tests in CI

What it did not have: any homepage or discovery, real venues or places, maps, live data, accounts, a backend or database, real payments, emails, reviews, admin.

## 2. Gap analysis against the brief

| Brief section | Before | After this upgrade | Still to do |
|---|---|---|---|
| 1. Premium homepage | none | Cinematic hero (real stadium photo, live React Three Fiber stadium with floodlights switching on, floating balls, crowd flashes, sweeping lights), 13-sport strip, live/upcoming/results, trending stadiums, events at famous venues, popular players, how-it-works | Licensed hero video; reviews section (needs Phase 6 backend) |
| 2. Global map + routes | none | Leaflet + OpenStreetMap world map, 45 real stadiums, filters (continent, country, city, sport, capacity, fixtures), search plus worldwide OpenStreetMap search, near-me with permission, info card. Route planner from your location or any typed town: drive / cycle / walk via OSRM, distance and time, route on the map, flight estimate for intercontinental trips, public transport and directions in Google Maps. Nearby airports, rail, metro, bus, taxi, parking, hotels, restaurants, hospitals, police (Overpass) | Transit times in-app (needs a paid transit API) |
| 3. Multi-sport discovery | 6 generic venues | 13 sports, 45 real venues on 6 continents; facts (coordinates, capacity, opening year, address) from Wikidata; photos and descriptions from Wikipedia | Seating charts, ticket prices, accessibility and F&B per real venue (needs venue data or admin entry) |
| 4. 3D stadium + seats | strong | Every stadium opens the 3D engine (its own model for St James' Park, the closest sport model for the rest) | R3F port of the engine, seat-colour states for reserved, booking cart for several seats, confirmation animation, real seat maps per venue |
| 5. Live matches | none | Real fixtures and results from TheSportsDB (status: live/upcoming/completed/postponed), match pages with teams, venue, official highlight video, "updated at" stamp and honest fallbacks. Real-time scores switch on with `VITE_SPORTSDB_KEY` (premium) | Premium key (or API-Football) for in-play scores; match statistics |
| 6. International food | in-seat demo menu | World food guide: 29 dishes from 15 countries, veg/non-veg and allergen filters, local dishes on each stadium page | Vendor menus, prices in local currency, pre-ordering, add to match-day cart |
| 7. Players | none | 20 players across 9 sports, cinematic cards, profiles with photo, nationality, position, current team (live), highlights, biography, related stadiums | Statistics feed, upcoming matches per player |
| 8. Reviews | none | — | Phase 6: verified-booking reviews, ratings, photo upload, helpful votes, moderation |
| 9. Booking system | demo checkout | Unchanged (demo) | Phase 6: accounts, server-side holds with DB transactions (no double booking), payments, emails, real QR tickets, history, refunds, currencies |
| 10. Travel facilities | none | Local time, live weather + 3-day outlook (Open-Meteo), currency + live ECB exchange rate to your currency, language, translator link, route planner and nearby services | Match Day Planner that saves an itinerary; hotel booking partner |
| 11. Animations | intro fly-in | Page transitions, scroll reveals, card hovers, glowing map markers, floodlight sweep, 3D hero | GSAP stadium entrance, scoreboard, QR reveal |
| 12. Stack | Vite + TS + Three.js | + React 19, React Router 8, Tailwind 4, Framer Motion, React Three Fiber, Drei, Leaflet | Express API + Postgres (Phase 6) |
| 13. Admin | none | — | Phase 6 |
| 14. Premium extras | — | Wishlist (saved stadiums/players), currency preference | AI recommendations, trip planner, group booking, notifications, multi-language UI, accessibility mode, fan community |

## 3. Data sources (all real, no keys needed today)

| What | Source | Notes |
|---|---|---|
| Venue facts | Wikidata (queried once, stored in `src/app/data/stadiums.ts`) | Cited in the file |
| Photos, summaries | Wikipedia REST API | Freely licensed; every photo links to its article for author and licence |
| Fixtures, results, teams, players | TheSportsDB v1 (free key) | Set `VITE_SPORTSDB_KEY` for the premium v2 live scores |
| Map tiles | OpenStreetMap standard tiles, darkened in CSS (`VITE_MAP_TILES` swaps provider) | Attribution shown |
| Routes | OSRM servers run by FOSSGIS (routing.openstreetmap.de) | Car, bike, foot; fair-use |
| Geocoding | Nominatim | 1 request per search, on submit only |
| Nearby places | Overpass API | Cached per stadium for 24 h |
| Weather | Open-Meteo | |
| Exchange rates | Frankfurter (ECB) | |

Nothing is simulated: when a service fails the page says so, and live data carries an "updated" time.

## 4. Next phases

- **Phase 3, 3D booking:** booking cart for several seats, reserved/unavailable colours, confirmation and QR reveal animations, seat-view preview inside the stadium page, more real venue models (start with the six named in the brief).
- **Phase 4, live sports:** premium data key, in-play scores with polling, match statistics, player stats.
- **Phase 5, visitor experience:** saved Match Day Planner, vendor menus and pre-orders, hotels partner, multi-language UI.
- **Phase 6, backend:** Node/Express API on Render + Postgres (the Neon database and the hold/confirm/cancel SQL functions already built for Grandstand in the BookMyShow repo can be reused), JWT or Neon Auth, international payments (Stripe; Razorpay already wired in Grandstand for India), email confirmations, QR verification, reviews with moderation, admin dashboard.

Decisions needed from the owner before Phase 6: which payment provider and account, which email sender domain, whether to share the Grandstand database, and a sports data plan (TheSportsDB premium or API-Football).
