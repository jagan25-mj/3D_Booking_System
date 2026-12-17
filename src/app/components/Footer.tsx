import { Link } from 'react-router';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-white/10 bg-night">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 text-sm text-slate-400 sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-display text-lg uppercase tracking-wider text-white">Stadium<span className="text-volt">Seat</span>View</p>
          <p className="mt-2">See the view from your seat before you buy, and plan the whole match day: route, weather, food and more.</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Link to="/explore" className="hover:text-white">World map</Link>
          <Link to="/stadiums" className="hover:text-white">Stadiums</Link>
          <Link to="/matches" className="hover:text-white">Matches</Link>
          <Link to="/players" className="hover:text-white">Players</Link>
          <Link to="/food" className="hover:text-white">Stadium food</Link>
          <a href="/stadium-3d.html" className="hover:text-white">3D seat view</a>
        </div>
        <div className="space-y-1 text-xs">
          <p className="font-semibold text-slate-300">Data and media</p>
          <p>Fixtures and results: TheSportsDB. Photos and summaries: Wikipedia / Wikimedia Commons (each photo links to its source and licence). Venue facts: Wikidata.</p>
          <p>Maps © OpenStreetMap contributors · routes by OSRM (FOSSGIS) · weather by Open-Meteo · exchange rates by Frankfurter (ECB).</p>
          <p>Ticketing in the 3D view is a demo: nothing is charged.</p>
        </div>
      </div>
    </footer>
  );
}
