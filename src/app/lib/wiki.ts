import { fetchJson } from './fetchJson';

/**
 * Photos and summaries from Wikipedia's REST API. Wikipedia lead images are freely licensed
 * (Wikimedia Commons); we always link back to the article, where the image's author and licence
 * are listed.
 */
export interface WikiSummary {
  title: string;
  extract: string;
  image?: string;
  thumb?: string;
  url: string;
}

interface RestSummary {
  title: string;
  extract?: string;
  thumbnail?: { source: string };
  originalimage?: { source: string; width: number };
  content_urls?: { desktop?: { page?: string } };
}

/**
 * Wikimedia thumbnails can be re-requested at other widths by rewriting the size in the URL, but
 * only at its standard sizes (others are refused), so round up to the next one.
 */
const STEPS = [120, 250, 330, 500, 960, 1280, 1920];
function sized(src: string | undefined, width: number): string | undefined {
  if (!src) return undefined;
  const w = STEPS.find((s) => s >= width) ?? 1920;
  return src.replace(/\/(\d+)px-/, `/${w}px-`);
}

export async function wikiSummary(title: string, width = 1280): Promise<WikiSummary> {
  const r = await fetchJson<RestSummary>(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`,
    { ttlMs: 24 * 3600_000 },
  );
  const orig = r.originalimage;
  const step = STEPS.find((s) => s >= width) ?? 1920;
  const image = orig && orig.width <= step ? orig.source : sized(r.thumbnail?.source, width) ?? orig?.source;
  return {
    title: r.title,
    extract: r.extract ?? '',
    image,
    thumb: r.thumbnail?.source,
    url: r.content_urls?.desktop?.page ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
  };
}
