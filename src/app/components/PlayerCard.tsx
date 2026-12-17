import { motion } from 'framer-motion';
import { Link } from 'react-router';
import type { Player } from '../data/players';
import { sportById } from '../data/sports';
import { WikiImage } from './WikiImage';

export function PlayerCard({ p }: { p: Player }) {
  const sport = sportById(p.sport);
  return (
    <motion.div whileHover={{ y: -8, rotateX: 4 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }} style={{ perspective: 800 }}>
      <Link to={`/players/${p.id}`} className="group relative block overflow-hidden rounded-3xl border border-white/10 shadow-2xl shadow-black/50">
        <WikiImage title={p.wiki} width={500} alt={p.name} className="aspect-[3/4]" imgClassName="object-top grayscale-[35%] transition duration-700 group-hover:scale-105 group-hover:grayscale-0" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night via-night/30 to-transparent" />
        <div className="pointer-events-none absolute inset-0 opacity-0 transition duration-500 group-hover:opacity-100" style={{ background: `radial-gradient(circle at 50% 120%, ${sport?.color}55, transparent 60%)` }} />
        <div className="absolute inset-x-0 bottom-0 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-300">
            {sport?.icon} {sport?.name} · {p.flag}
          </p>
          <h3 className="font-display text-2xl font-semibold uppercase leading-none tracking-wide">{p.name}</h3>
          <p className="mt-1 text-sm text-slate-300">{p.role}{p.retired ? ' · Retired' : ''}</p>
        </div>
      </Link>
    </motion.div>
  );
}
