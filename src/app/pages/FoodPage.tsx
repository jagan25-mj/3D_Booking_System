import { useMemo, useState } from 'react';
import { DishCard } from '../components/DishCard';
import { Chip, SectionHeader } from '../components/ui';
import { CUISINES, DISHES } from '../data/food';

export default function FoodPage() {
  const [cuisine, setCuisine] = useState('');
  const [diet, setDiet] = useState<'' | 'veg' | 'nonveg'>('');
  const [noAllergen, setNoAllergen] = useState('');
  const allergens = [...new Set(DISHES.flatMap((d) => d.allergens))].sort();
  const list = useMemo(
    () =>
      DISHES.filter(
        (d) =>
          (!cuisine || d.cuisine === cuisine) &&
          (!diet || (diet === 'veg' ? d.vegetarian : !d.vegetarian)) &&
          (!noAllergen || !d.allergens.includes(noAllergen)),
      ),
    [cuisine, diet, noAllergen],
  );
  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
      <SectionHeader eyebrow="Global stadium food" title="Taste the world's grounds" />
      <p className="mb-6 max-w-2xl text-slate-400">From biryani at Indian cricket grounds to meat pies at the MCG and hot dogs at the ballpark: explore what fans eat on match day before you travel.</p>
      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={!cuisine} onClick={() => setCuisine('')}>All countries</Chip>
        {CUISINES.filter((c) => DISHES.some((d) => d.cuisine === c.id)).map((c) => (
          <Chip key={c.id} active={cuisine === c.id} onClick={() => setCuisine(c.id)}>{c.flag} {c.country}</Chip>
        ))}
      </div>
      <div className="mb-8 flex flex-wrap items-center gap-2">
        <Chip active={!diet} onClick={() => setDiet('')}>Any diet</Chip>
        <Chip active={diet === 'veg'} color="#22c55e" onClick={() => setDiet('veg')}>Vegetarian</Chip>
        <Chip active={diet === 'nonveg'} color="#f43f5e" onClick={() => setDiet('nonveg')}>Non-vegetarian</Chip>
        <select value={noAllergen} onChange={(e) => setNoAllergen(e.target.value)} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm" aria-label="Exclude allergen">
          <option value="" className="bg-slate-900">No allergen filter</option>
          {allergens.map((a) => <option key={a} value={a} className="bg-slate-900">Without {a}</option>)}
        </select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{list.map((d) => <DishCard key={d.id} d={d} />)}</div>
      {!list.length && <p className="text-slate-400">No dishes match these filters.</p>}
      <p className="mt-6 text-xs text-slate-500">Allergen notes list typical ingredients, not a vendor's declaration. Vendor menus, prices and pre-ordering arrive as venues connect their food vendors.</p>
    </div>
  );
}
