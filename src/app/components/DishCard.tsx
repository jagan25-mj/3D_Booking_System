import type { Dish } from '../data/food';
import { CUISINES } from '../data/food';
import { WikiImage } from './WikiImage';

export function DishCard({ d }: { d: Dish }) {
  const c = CUISINES.find((x) => x.id === d.cuisine);
  return (
    <div className="glass group overflow-hidden rounded-2xl">
      <div className="relative">
        <WikiImage title={d.wiki} width={480} alt={d.name} className="aspect-[4/3]" imgClassName="transition duration-700 group-hover:scale-110" />
        <span className={`absolute top-2 left-2 rounded-full px-2 py-0.5 text-xs font-semibold ${d.vegetarian ? 'bg-green-500/90 text-white' : 'bg-rose-600/90 text-white'}`}>
          {d.vegetarian ? 'Veg' : 'Non-veg'}
        </span>
      </div>
      <div className="p-4">
        <p className="text-xs text-slate-400">{c?.flag} {c?.country}</p>
        <h3 className="font-display text-lg uppercase tracking-wide">{d.name}</h3>
        <p className="mt-1 text-sm text-slate-400">{d.description}</p>
        <p className="mt-2 text-xs text-slate-500">
          {d.allergens.length ? `Typically contains: ${d.allergens.join(', ')}` : 'No common allergens typically'} · check with the vendor
        </p>
      </div>
    </div>
  );
}
