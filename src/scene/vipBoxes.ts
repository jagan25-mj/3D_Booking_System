import * as THREE from 'three';
import type { Stadium } from '../data/loadData';
import type { SeatTuple } from '../data/types';
import type { VipBox } from '../data/vipBoxes';

/** Height of the glass roof above the back row's tread. */
const ROOM_HEIGHT = 2.3;
/** Height of the glass balustrade in front of the first row. */
const BALUSTRADE = 1.0;
const FASCIA = 0.55;
const GOLD = 0xd4af37;

type V3 = [number, number, number];

/** Gold lettering on a dark fascia board, e.g. "VIP · BOX 3". */
function fasciaTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#14161a';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#d4af37';
  c.font = '700 38px system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, canvas.width / 2, canvas.height / 2 + 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Glazed hospitality boxes over their seats: glass side walls, back and roof, a glass balustrade
 * in front of the first row, gold edges and a lettered fascia facing the pitch. The front above
 * the balustrade stays open: the camera comes in that way, below the roof, on its way to a seat.
 * The roof sits above the eyes of the rows behind, which look down past it to the pitch.
 */
export function buildVipBoxes(stadium: Stadium, boxes: readonly VipBox[]): THREE.Group {
  const group = new THREE.Group();
  group.name = 'vip-boxes';
  if (!boxes.length) return group;
  const { spacing, inset } = stadium.data.seat;

  const glass: number[] = [];
  const edges: number[] = [];
  const quad = (a: V3, b: V3, c: V3, d: V3) => glass.push(...a, ...b, ...c, ...a, ...c, ...d);
  const edge = (a: V3, b: V3) => edges.push(...a, ...b);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xa9d2e3,
    roughness: 0.08,
    metalness: 0.4,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  for (const box of boxes) {
    const sec = stadium.sections[box.section];
    const front = box.rows[0];
    const back = box.rows[box.rows.length - 1];
    const t = (row: number, seat: number): SeatTuple => sec.rows[row].seats[seat];
    const fl = t(front.row, front.from);
    const fr = t(front.row, front.to - 1);
    const bl = t(back.row, back.from);
    const br = t(back.row, back.to - 1);

    // Facing (towards the pitch) and right-hand directions of a seat, from its yaw.
    const dirs = (s: SeatTuple) => ({ fx: Math.sin(s[4]), fz: Math.cos(s[4]), rx: -Math.cos(s[4]), rz: Math.sin(s[4]) });
    const half = spacing / 2 + 0.05;
    // Point at the side edge (side -1 left, +1 right) of a seat, `ahead` metres towards the pitch.
    const at = (s: SeatTuple, side: number, ahead: number, y: number): V3 => {
      const d = dirs(s);
      return [s[1] + d.rx * half * side + d.fx * ahead, y, s[3] + d.rz * half * side + d.fz * ahead];
    };
    const y0 = fl[2];
    const top = bl[2] + ROOM_HEIGHT;
    const toFront = -inset;
    const toBack = sec.rowDepth - inset;

    const FLB = at(fl, -1, toFront, y0 - 0.3);
    const FRB = at(fr, 1, toFront, y0 - 0.3);
    const FLT = at(fl, -1, toFront, top);
    const FRT = at(fr, 1, toFront, top);
    const BLB = at(bl, -1, toBack, bl[2]);
    const BRB = at(br, 1, toBack, br[2]);
    const BLT = at(bl, -1, toBack, top);
    const BRT = at(br, 1, toBack, top);

    quad(FLB, BLB, BLT, FLT); // left wall
    quad(FRB, FRT, BRT, BRB); // right wall
    quad(BLB, BRB, BRT, BLT); // back
    quad(FLT, BLT, BRT, FRT); // roof
    const FLR = at(fl, -1, toFront, y0 + BALUSTRADE);
    const FRR = at(fr, 1, toFront, y0 + BALUSTRADE);
    quad(FLB, FRB, FRR, FLR); // balustrade

    for (const [a, b] of [
      [FLB, FLT], [FRB, FRT], [BLT, BRT], [FLT, BLT], [FRT, BRT], [FLR, FRR], [BLB, BLT], [BRB, BRT],
    ] as Array<[V3, V3]>) edge(a, b);

    // Fascia board along the roof's front edge, lettered on the side facing the pitch.
    const width = Math.hypot(FRT[0] - FLT[0], FRT[2] - FLT[2]);
    const fascia = new THREE.Mesh(
      new THREE.PlaneGeometry(width, FASCIA),
      new THREE.MeshBasicMaterial({ map: fasciaTexture(`VIP · ${box.name.toUpperCase()}`) }),
    );
    fascia.position.set((FLT[0] + FRT[0]) / 2, top + FASCIA / 2, (FLT[2] + FRT[2]) / 2);
    fascia.rotation.y = (fl[4] + fr[4]) / 2;
    fascia.name = `vip-fascia-${box.index + 1}`;
    group.add(fascia);
  }

  const glassGeo = new THREE.BufferGeometry();
  glassGeo.setAttribute('position', new THREE.Float32BufferAttribute(glass, 3));
  glassGeo.computeVertexNormals();
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.name = 'vip-glass';
  glassMesh.renderOrder = 2;
  group.add(glassMesh);

  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edges, 3));
  const lines = new THREE.LineSegments(edgeGeo, new THREE.LineBasicMaterial({ color: GOLD }));
  lines.name = 'vip-edges';
  group.add(lines);
  return group;
}
