import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { StadiumCard } from '../components/StadiumCard';
import { Chip, SectionHeader } from '../components/ui';
import { SPORTS, sportById, type SportId } from '../data/sports';
import { STADIUMS } from '../data/stadiums';

export default function StadiumsPage() {
  const [params, setParams] = useSearchParams();
  const sport = (params.get('sport') ?? '') as SportId | '';
  const list = useMemo(() => STADIUMS.filter((s) => !sport || s.sports.includes(sport)), [sport]);
  const set = (v: string) => setParams(v ? { sport: v } : {}, { replace: true });
  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
      <SectionHeader
        eyebrow={sport ? `${sportById(sport)?.icon} ${sportById(sport)?.name}` : 'Every sport'}
        title={sport ? `${sportById(sport)?.name} venues` : 'Stadiums of the world'}
        action={<Link to={`/explore${sport ? `?sport=${sport}` : ''}`} className="text-sm text-volt hover:underline">See them on the map →</Link>}
      />
      <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-2">
        <Chip active={!sport} onClick={() => set('')}>All</Chip>
        {SPORTS.map((s) => (
          <Chip key={s.id} active={sport === s.id} color={s.color} onClick={() => set(s.id)}>
            {s.icon} {s.name}
          </Chip>
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((s) => <StadiumCard key={s.id} s={s} />)}
      </div>
    </div>
  );
}
