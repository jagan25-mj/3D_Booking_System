import { Link } from 'react-router';
import { PlayerCard } from '../components/PlayerCard';
import { StadiumCard } from '../components/StadiumCard';
import { EmptyState, SectionHeader } from '../components/ui';
import { playerById, type Player } from '../data/players';
import { stadiumById, type Stadium } from '../data/stadiums';
import { usePrefs } from '../lib/prefs';

export default function SavedPage() {
  const { saved } = usePrefs();
  const stadiums = saved.filter((k) => k.startsWith('stadium:')).map((k) => stadiumById(k.slice(8))).filter((s): s is Stadium => !!s);
  const players = saved.filter((k) => k.startsWith('player:')).map((k) => playerById(k.slice(7))).filter((p): p is Player => !!p);
  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 pt-28 sm:px-6">
      <SectionHeader eyebrow="Your wishlist" title="Saved" />
      {!stadiums.length && !players.length && (
        <EmptyState>
          Nothing saved yet. Tap ♡ on any <Link className="text-volt hover:underline" to="/stadiums">stadium</Link> or <Link className="text-volt hover:underline" to="/players">player</Link>. Saved items stay in this browser.
        </EmptyState>
      )}
      {stadiums.length > 0 && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{stadiums.map((s) => <StadiumCard key={s.id} s={s} />)}</div>}
      {players.length > 0 && <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{players.map((p) => <PlayerCard key={p.id} p={p} />)}</div>}
    </div>
  );
}
