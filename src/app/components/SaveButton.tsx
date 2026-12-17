import { usePrefs } from '../lib/prefs';

export function SaveButton({ id, label, className = '' }: { id: string; label: string; className?: string }) {
  const { isSaved, toggleSaved } = usePrefs();
  const on = isSaved(id);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSaved(id);
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${label} from saved` : `Save ${label}`}
      className={`grid size-9 place-items-center rounded-full border border-white/15 bg-black/40 text-lg backdrop-blur transition hover:scale-110 ${on ? 'text-rose-400' : 'text-white'} ${className}`}
    >
      {on ? '♥' : '♡'}
    </button>
  );
}
