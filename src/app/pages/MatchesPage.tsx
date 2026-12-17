import { useMemo, useState } from 'react';
import { MatchCard } from '../components/MatchCard';
import { Chip, DataStamp, EmptyState, ErrorState, SectionHeader, Skeleton } from '../components/ui';
import { SPORTS } from '../data/sports';
import { matchesAround } from '../lib/matches';
import { hasLiveScores, type MatchStatus } from '../lib/sportsdb';
import { useAsync } from '../lib/useAsync';

const DAYS = [
  { d: -1, label: 'Yesterday' },
  { d: 0, label: 'Today' },
  { d: 1, label: 'Tomorrow' },
  { d: 2, label: 'In 2 days' },
];

const SPORT_OPTIONS = SPORTS.filter((s) => s.sportsDb).map((s) => ({ name: s.sportsDb!, label: `${s.icon} ${s.name}` }));

export default function MatchesPage() {
  const [day, setDay] = useState(0);
  const [sport, setSport] = useState('Soccer');
  const [status, setStatus] = useState<MatchStatus | ''>('');
  const res = useAsync(() => matchesAround([sport], [day]), [sport, day]);
  const list = useMemo(() => (res.status === 'ok' ? res.data.data.filter((m) => !status || m.status === status) : []), [res, status]);
  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
      <SectionHeader eyebrow="Live sports" title="Matches around the world" />
      <div className="mb-4 flex flex-wrap gap-2">
        {DAYS.map((x) => (
          <Chip key={x.d} active={day === x.d} onClick={() => setDay(x.d)}>{x.label}</Chip>
        ))}
      </div>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {SPORT_OPTIONS.map((s) => (
          <Chip key={s.name} active={sport === s.name} onClick={() => setSport(s.name)}>{s.label}</Chip>
        ))}
      </div>
      <div className="mb-8 flex flex-wrap gap-2">
        {(['', 'live', 'upcoming', 'completed', 'postponed'] as const).map((s) => (
          <Chip key={s} active={status === s} onClick={() => setStatus(s)}>{s ? s[0].toUpperCase() + s.slice(1) : 'Any status'}</Chip>
        ))}
      </div>
      {!hasLiveScores && (
        <p className="mb-6 rounded-xl border border-amber-400/20 bg-amber-400/5 px-4 py-3 text-sm text-amber-100">
          Schedules and final results are real (TheSportsDB). Minute-by-minute live scores need a premium data key, so in-play scores may lag until full time. We never show simulated scores.
        </p>
      )}
      {res.status === 'loading' && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-40" />)}</div>}
      {res.status === 'error' && <ErrorState detail="The sports data service did not respond. Please try again shortly." onRetry={res.reload} />}
      {res.status === 'ok' && (
        <>
          {list.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((m) => <MatchCard key={m.id} m={m} />)}</div> : <EmptyState>No matches in our feed for this day and sport.</EmptyState>}
          <div className="mt-4"><DataStamp source="TheSportsDB" href="https://www.thesportsdb.com" at={res.data.fetchedAt} /></div>
        </>
      )}
    </div>
  );
}
