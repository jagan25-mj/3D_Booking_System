import { Link, useParams } from 'react-router';
import { DataStamp, ErrorState, Skeleton } from '../components/ui';
import { stadiumById } from '../data/stadiums';
import { engineUrl } from '../lib/links';
import { stadiumForVenue } from '../lib/matches';
import { lookupEvent, lookupTeam, type Match, type Team } from '../lib/sportsdb';
import { useAsync } from '../lib/useAsync';

function youtubeEmbed(url?: string): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

async function load(id: string): Promise<{ m: Match; home: Team | null; away: Team | null; at: Date }> {
  const m = await lookupEvent(id);
  if (!m) throw new Error('Match not found');
  const [home, away] = await Promise.all([m.homeId ? lookupTeam(m.homeId).catch(() => null) : null, m.awayId ? lookupTeam(m.awayId).catch(() => null) : null]);
  return { m, home, away, at: new Date() };
}

function TeamBlock({ name, team, badge }: { name: string; team: Team | null; badge?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {badge ? <img src={badge} alt="" className="size-24 object-contain drop-shadow-[0_0_25px_rgba(59,130,246,0.5)]" /> : <div className="size-24 rounded-full bg-white/10" />}
      <h2 className="font-display text-2xl uppercase">{name}</h2>
      {team?.league && <p className="text-xs text-slate-400">{team.league}{team.formed ? ` · founded ${team.formed}` : ''}</p>}
    </div>
  );
}

export default function MatchPage() {
  const { id = '' } = useParams();
  const res = useAsync(() => load(id), [id]);
  if (res.status === 'loading') return <div className="mx-auto max-w-5xl px-4 pt-28"><Skeleton className="h-72" /></div>;
  if (res.status === 'error') return <div className="mx-auto max-w-5xl px-4 pt-28"><ErrorState title="We couldn't load this match" detail={res.error} onRetry={res.reload} /></div>;
  const { m, home, away, at } = res.data;
  const stadium = stadiumById(stadiumForVenue(m.venue));
  const video = youtubeEmbed(m.video);
  const showScore = m.homeScore != null && m.status !== 'upcoming';
  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 pt-28 sm:px-6">
      <div className="glass relative overflow-hidden rounded-3xl p-8">
        {m.thumb && <img src={m.thumb} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-20" />}
        <p className="text-center text-sm text-slate-400">
          {m.league}{m.season ? ` · ${m.season}` : ''}{m.round ? ` · Round ${m.round}` : ''}
        </p>
        <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-6">
          <TeamBlock name={m.home} team={home} badge={m.homeBadge} />
          <div className="text-center">
            <p className="font-display text-6xl tabular-nums">{showScore ? `${m.homeScore}–${m.awayScore ?? 0}` : 'VS'}</p>
            <p className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${m.status === 'live' ? 'bg-rose-500' : 'bg-white/10'}`}>
              {m.status === 'live' ? 'LIVE' : m.status === 'completed' ? 'Full time' : m.status === 'postponed' ? 'Postponed' : 'Upcoming'}
            </p>
          </div>
          {m.away ? <TeamBlock name={m.away} team={away} badge={m.awayBadge} /> : <div />}
        </div>
        <div className="mt-6 text-center text-sm text-slate-300">
          {m.start && (
            <p>
              {m.start.toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })} <span className="text-slate-500">(your time)</span>
            </p>
          )}
          <p className="mt-1">📍 {m.venue || 'Venue to be confirmed'}{m.country ? `, ${m.country}` : ''}</p>
          {m.spectators ? <p className="mt-1 text-slate-400">Attendance {m.spectators.toLocaleString()}</p> : null}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="glass rounded-2xl p-6">
          <h3 className="font-display text-xl uppercase">Tickets</h3>
          {stadium ? (
            <>
              <p className="mt-2 text-sm text-slate-400">Preview your seat at {stadium.name} in 3D, compare zones and hold seats (demo checkout).</p>
              <div className="mt-4 flex flex-wrap gap-2 text-sm font-semibold">
                <a href={engineUrl(stadium)} className="glow-btn rounded-full px-5 py-2">Choose seats in 3D</a>
                <Link to={`/stadiums/${stadium.id}`} className="rounded-full border border-white/15 px-5 py-2 hover:bg-white/10">Venue and travel</Link>
              </div>
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-400">This venue isn't in our catalogue yet, so tickets aren't available here. Check the home club's official site.</p>
          )}
        </div>
        <div className="glass rounded-2xl p-6">
          <h3 className="font-display text-xl uppercase">About the teams</h3>
          {[home, away].filter((t): t is Team => !!t).map((t) => (
            <p key={t.id} className="mt-2 line-clamp-4 text-sm text-slate-400">
              <strong className="text-slate-200">{t.name}</strong>: {t.description?.split('\n')[0] ?? 'No description available.'}
            </p>
          ))}
          {!home && !away && <p className="mt-2 text-sm text-slate-400">No team details available.</p>}
        </div>
      </div>

      {video && (
        <div>
          <h3 className="mb-3 font-display text-xl uppercase">Highlights</h3>
          <div className="aspect-video overflow-hidden rounded-2xl border border-white/10">
            <iframe src={video} title={`${m.title} highlights`} className="h-full w-full" allow="encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
          </div>
          <p className="mt-2 text-xs text-slate-500">Official highlights linked by TheSportsDB, played from YouTube.</p>
        </div>
      )}
      {m.description && <p className="text-sm leading-relaxed text-slate-300">{m.description}</p>}
      <DataStamp source="TheSportsDB" href="https://www.thesportsdb.com" at={at} />
    </div>
  );
}
