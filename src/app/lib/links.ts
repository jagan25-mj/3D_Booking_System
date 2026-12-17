import type { Stadium } from '../data/stadiums';
import { sportById } from '../data/sports';

/** The 3D seat-view page for a stadium: its own model when we have one, otherwise the closest model for its sport. */
export function engineUrl(s: Stadium): string {
  const venue = s.engine ?? sportById(s.sports[0])?.engine ?? 'default';
  return `/stadium-3d.html?venue=${venue}`;
}

/** Whether the 3D model is the stadium itself or a generic model of the same kind. */
export const hasOwnModel = (s: Stadium) => Boolean(s.engine);
