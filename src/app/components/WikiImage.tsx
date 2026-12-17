import { useAsync } from '../lib/useAsync';
import { wikiSummary } from '../lib/wiki';

/** A freely licensed photo from the Wikipedia article, with a credit link to it. */
export function WikiImage({
  title,
  width = 960,
  className = '',
  imgClassName = '',
  alt,
  credit = true,
  eager,
}: {
  title: string;
  width?: number;
  className?: string;
  imgClassName?: string;
  alt: string;
  credit?: boolean;
  eager?: boolean;
}) {
  const s = useAsync(() => wikiSummary(title, width), [title, width]);
  return (
    <div className={`${/\b(absolute|fixed)\b/.test(className) ? '' : 'relative '}overflow-hidden bg-gradient-to-br from-navy to-night ${className}`}>
      {s.status === 'loading' && <div className="absolute inset-0 animate-pulse bg-white/5" />}
      {s.status === 'ok' && s.data.image && (
        <img
          src={s.data.image}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={(e) => {
            // Fall back to the thumbnail Wikipedia picked if a resized one is refused.
            const img = e.currentTarget;
            if (s.data.thumb && img.src !== s.data.thumb) img.src = s.data.thumb;
          }}
          className={`h-full w-full object-cover ${imgClassName}`}
        />
      )}
      {(s.status === 'error' || (s.status === 'ok' && !s.data.image)) && (
        <div className="absolute inset-0 grid place-items-center text-xs text-slate-500">No photo available</div>
      )}
      {credit && s.status === 'ok' && s.data.image && (
        <a
          href={s.data.url}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="absolute right-1.5 bottom-1.5 z-10 rounded bg-black/55 px-1.5 py-0.5 text-[10px] text-slate-300 hover:text-white"
          title="Photo from Wikipedia / Wikimedia Commons: see the article for author and licence"
        >
          Photo: Wikimedia
        </a>
      )}
    </div>
  );
}
