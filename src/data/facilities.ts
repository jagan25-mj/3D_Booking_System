import { bowlPieces, PIECE_SIDES, pointOnPiece } from './bowlPath';
import type { StadiumData } from './types';

/** The last four are added by the City Explorer for its venues (demo layout), never worked out here. */
export type FacilityKind = 'gate' | 'exit' | 'washroom' | 'parking' | 'food' | 'firstaid' | 'accessible' | 'vip';

/** Something a fan needs to find: an entrance gate, an exit tunnel, washrooms or a car park. */
export interface Facility {
  kind: FacilityKind;
  /** e.g. "Gate C", "Washrooms 4", "Car park P2". */
  name: string;
  x: number;
  y: number;
  z: number;
  /** Car parks: size along x and z, metres. */
  size?: [number, number];
  /** Car parks and exits: the gate they lead to. */
  gate?: string;
  /** Marker colour override, e.g. a food court's price band. */
  tone?: string;
}

/** Width of the paved apron round the outer walls when the data doesn't give one. */
const DEFAULT_APRON = 15;
/** A car park's depth out from the apron, and the gap to it. */
const LOT_DEPTH = 45;
const LOT_GAP = 12;

const letter = (i: number) => String.fromCharCode(65 + i);

/**
 * Works out the venue's facilities from its building shell, so every venue gets them without
 * a config change:
 *
 * - an entrance gate in the outer wall behind the middle of every stand (A, B, C... round the bowl);
 * - an exit at every tunnel mouth (vomitory) coming up through the seats;
 * - washrooms on the concourse behind each stand's lower tier, two per straight stand, one per corner;
 * - a car park outside each straight stand's gate, beyond the apron, unless buildings stand there.
 */
export function findFacilities(data: StadiumData): Facility[] {
  const shell = data.shell;
  if (!shell) return [];
  const pieces = bowlPieces(shell.shape);
  const apron = shell.apron ?? DEFAULT_APRON;
  const out: Facility[] = [];
  const gateOf = new Map<number, string>();
  /** Evenly spread fractions along a piece: one per `every` metres of a straight, at least `min`. */
  const spread = (i: number, every: number, min: number) => {
    const piece = pieces[i];
    if (piece.kind !== 'line') return [0.5];
    const k = Math.max(min, Math.round(Math.hypot(piece.x1 - piece.x0, piece.z1 - piece.z0) / every));
    return Array.from({ length: k }, (_, j) => (j + 0.5) / k);
  };

  let g = 0;
  shell.stands.forEach((stand, i) => {
    if (!stand) return;
    const ts = spread(i, 100, 1);
    ts.forEach((t, j) => {
      const p = pointOnPiece(pieces[i], shell.shape, stand.outerD + 0.5, t);
      const name = `Gate ${letter(g++)}`;
      // The car park outside a stand leads to its middle gate.
      if (j === Math.floor((ts.length - 1) / 2)) gateOf.set(i, name);
      out.push({ kind: 'gate', name, x: p.x, y: 0, z: p.z });
    });
  });

  let n = 1;
  for (const o of shell.openings ?? []) {
    if (o.kind !== 'vomitory') continue;
    const pi = PIECE_SIDES.indexOf(o.side);
    const tier = shell.stands[pi]?.tiers.find((t) => t.id === o.tier);
    if (!tier) continue;
    // The tunnel mouth, at the back of the gap through the rows.
    const p = pointOnPiece(pieces[pi], shell.shape, tier.frontD + o.rows[1] * tier.rowDepth, o.t);
    out.push({ kind: 'exit', name: `Exit ${n++}`, x: p.x, y: o.floorY, z: p.z, gate: gateOf.get(pi) });
  }

  n = 1;
  shell.stands.forEach((stand, i) => {
    if (!stand) return;
    const lower = stand.tiers[0];
    for (const t of spread(i, 50, 2)) {
      const p = pointOnPiece(pieces[i], shell.shape, lower.backD + 2, t);
      out.push({ kind: 'washroom', name: `Washrooms ${n++}`, x: p.x, y: lower.topY, z: p.z });
    }
  });

  n = 1;
  const blocked = (shell.surroundings ?? []).map((b) => {
    const xs = b.rings[0].filter((_, k) => k % 2 === 0);
    const zs = b.rings[0].filter((_, k) => k % 2 === 1);
    return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
  });
  shell.stands.forEach((stand, i) => {
    if (!stand || pieces[i].kind !== 'line') return;
    const p = pointOnPiece(pieces[i], shell.shape, stand.outerD + apron + LOT_GAP + LOT_DEPTH / 2, 0.5);
    const along = Math.abs(p.nz) > 0.5;
    const len = Math.min(90, Math.max(40, pieces[i].kind === 'line' ? Math.hypot(pieces[i].x1 - pieces[i].x0, pieces[i].z1 - pieces[i].z0) : 60));
    const size: [number, number] = along ? [len, LOT_DEPTH] : [LOT_DEPTH, len];
    const [x0, z0, x1, z1] = [p.x - size[0] / 2, p.z - size[1] / 2, p.x + size[0] / 2, p.z + size[1] / 2];
    if (blocked.some(([a, b, c, d]) => x0 < c && x1 > a && z0 < d && z1 > b)) return;
    out.push({ kind: 'parking', name: `Car park P${n++}`, x: p.x, y: 0, z: p.z, size, gate: gateOf.get(i) });
  });
  return out;
}

/** The facility of a kind closest to a point, with its straight-line distance in metres. */
export function nearestFacility(list: readonly Facility[], kind: FacilityKind, at: readonly [number, number, number]): { facility: Facility; dist: number } | null {
  let best: { facility: Facility; dist: number } | null = null;
  for (const f of list) {
    if (f.kind !== kind) continue;
    const dist = Math.hypot(f.x - at[0], f.y - at[1], f.z - at[2]);
    if (!best || dist < best.dist) best = { facility: f, dist };
  }
  return best;
}

/** The nearest of every kind of facility to a seat's eye position. */
export function nearbyFacilities(list: readonly Facility[], eye: readonly [number, number, number]) {
  return {
    gate: nearestFacility(list, 'gate', eye),
    exit: nearestFacility(list, 'exit', eye),
    washroom: nearestFacility(list, 'washroom', eye),
    parking: nearestFacility(list, 'parking', eye),
  };
}

/** Label/text pairs for the seat card: how to reach the seat and what is close to it. */
export function describeFacilities(list: readonly Facility[], eye: readonly [number, number, number]): Array<[string, string]> {
  const n = nearbyFacilities(list, eye);
  const m = (d: number) => `${Math.round(d)} m`;
  const out: Array<[string, string]> = [];
  if (n.gate) out.push(['Entrance', `${n.gate.facility.name} · ${m(n.gate.dist)}`]);
  if (n.exit) out.push(['Nearest exit', `${n.exit.facility.name} · ${m(n.exit.dist)}`]);
  else if (n.gate) out.push(['Nearest exit', `${n.gate.facility.name} · ${m(n.gate.dist)}`]);
  if (n.washroom) out.push(['Washrooms', `${n.washroom.facility.name} · ${m(n.washroom.dist)}`]);
  if (n.parking) {
    const p = n.parking.facility;
    out.push(['Parking', `${p.name}${p.gate ? `, by ${p.gate}` : ''} · ${m(n.parking.dist)}`]);
  }
  return out;
}
