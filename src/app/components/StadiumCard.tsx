import { motion } from 'framer-motion';
import { Link } from 'react-router';
import { COUNTRY_INFO, type Stadium } from '../data/stadiums';
import { sportById } from '../data/sports';
import { SaveButton } from './SaveButton';
import { WikiImage } from './WikiImage';

export function StadiumCard({ s, distanceKm }: { s: Stadium; distanceKm?: number }) {
  return (
    <motion.div whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }}>
      <Link to={`/stadiums/${s.id}`} className="group block overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] shadow-xl shadow-black/40">
        <div className="relative">
          <WikiImage title={s.wiki} width={640} alt={s.name} className="aspect-[16/10]" imgClassName="transition duration-700 group-hover:scale-110" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night via-night/20 to-transparent" />
          <SaveButton id={`stadium:${s.id}`} label={s.name} className="absolute top-3 right-3" />
          <div className="absolute top-3 left-3 flex gap-1">
            {s.sports.slice(0, 3).map((id) => (
              <span key={id} className="rounded-full bg-black/50 px-2 py-0.5 text-xs backdrop-blur" title={sportById(id)?.name}>
                {sportById(id)?.icon}
              </span>
            ))}
          </div>
          <div className="absolute bottom-3 left-4 right-4">
            <h3 className="font-display text-xl font-semibold uppercase leading-tight tracking-wide">{s.name}</h3>
            <p className="text-sm text-slate-300">
              {COUNTRY_INFO[s.cc]?.flag} {s.city}, {s.country}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between px-4 py-3 text-xs text-slate-400">
          <span>{s.capacity ? `${s.capacity.toLocaleString()} seats` : 'Circuit grandstands'}</span>
          {distanceKm != null ? <span>{Math.round(distanceKm).toLocaleString()} km away</span> : s.opened && <span>Since {s.opened}</span>}
          <span className="text-volt transition group-hover:translate-x-1">Explore →</span>
        </div>
      </Link>
    </motion.div>
  );
}
