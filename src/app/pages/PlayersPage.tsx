import { useMemo, useState } from 'react';
import { PlayerCard } from '../components/PlayerCard';
import { Chip, Reveal, SectionHeader } from '../components/ui';
import { PLAYERS } from '../data/players';
import { SPORTS, type SportId } from '../data/sports';

export default function PlayersPage() {
  const [sport, setSport] = useState<SportId | ''>('');
  const sports = SPORTS.filter((s) => PLAYERS.some((p) => p.sport === s.id));
  const list = useMemo(() => PLAYERS.filter((p) => !sport || p.sport === sport), [sport]);
  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
      <SectionHeader eyebrow="International stars" title="Famous players" />
      <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={!sport} onClick={() => setSport('')}>All</Chip>
        {sports.map((s) => (
          <Chip key={s.id} active={sport === s.id} color={s.color} onClick={() => setSport(s.id)}>{s.icon} {s.name}</Chip>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {list.map((p, i) => (
          <Reveal key={p.id} delay={(i % 4) * 0.05}>
            <PlayerCard p={p} />
          </Reveal>
        ))}
      </div>
      <p className="mt-6 text-xs text-slate-500">Photos from Wikipedia / Wikimedia Commons under their stated licences; each photo links to its source.</p>
    </div>
  );
}
