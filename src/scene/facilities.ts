import * as THREE from 'three';
import type { Facility, FacilityKind } from '../data/facilities';

/** Marker colour and short label for each kind of facility. */
/** Marker height as a fraction of the screen. */
const HEIGHT: Record<FacilityKind, number> = { gate: 0.034, exit: 0.024, washroom: 0.026, parking: 0.036, food: 0.028, firstaid: 0.026, accessible: 0.028, vip: 0.028 };

const STYLE: Record<FacilityKind, { bg: string; icon: string }> = {
  gate: { bg: '#15803d', icon: '⇥' },
  exit: { bg: '#16a34a', icon: '↗' },
  washroom: { bg: '#2563eb', icon: 'WC' },
  parking: { bg: '#1d4ed8', icon: 'P' },
  food: { bg: '#b45309', icon: '' },
  firstaid: { bg: '#b91c1c', icon: '+' },
  accessible: { bg: '#0e7490', icon: '♿' },
  vip: { bg: '#a16207', icon: '♛' },
};

/** Fork and spoon, drawn with strokes so it looks the same on every device (no emoji font). */
function drawForkSpoon(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const dx of [-16, -10, -4]) {
    ctx.moveTo(cx + dx, cy - 22);
    ctx.lineTo(cx + dx, cy - 8);
  }
  ctx.moveTo(cx - 16, cy - 8);
  ctx.quadraticCurveTo(cx - 10, cy - 2, cx - 4, cy - 8);
  ctx.moveTo(cx - 10, cy - 4);
  ctx.lineTo(cx - 10, cy + 22);
  ctx.moveTo(cx + 12, cy - 2);
  ctx.lineTo(cx + 12, cy + 22);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx + 12, cy - 12, 6, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Marker label: "Gate C", "Exit 4", "WC", "P2". */
function markerText(f: Facility): string {
  if (f.kind === 'washroom') return 'WC';
  if (f.kind === 'parking') return f.name.replace('Car park ', '');
  return f.name;
}

function markerTexture(f: Facility): { tex: THREE.CanvasTexture; aspect: number } {
  const s = { ...STYLE[f.kind], ...(f.tone ? { bg: f.tone } : {}) };
  const text = markerText(f);
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  const font = 'bold 44px system-ui, sans-serif';
  ctx.font = font;
  const iconW = f.kind === 'parking' || f.kind === 'washroom' ? 0 : 64;
  const w = Math.ceil(ctx.measureText(text).width) + iconW + 44;
  c.width = w;
  c.height = 76;
  ctx.font = font;
  ctx.fillStyle = s.bg;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(3, 3, w - 6, 70, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  if (f.kind === 'food') drawForkSpoon(ctx, 22 + iconW / 2 - 6, 38);
  else if (iconW) {
    ctx.font = f.kind === 'washroom' ? 'bold 30px system-ui, sans-serif' : 'bold 46px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.icon, 22 + iconW / 2 - 6, 40);
  }
  ctx.font = font;
  ctx.textAlign = 'left';
  ctx.fillText(text, 22 + iconW, 40);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, aspect: w / 76 };
}

/** Bays painted across a car park, in rows facing an aisle down the middle. */
function lotTexture(sx: number, sz: number): THREE.CanvasTexture {
  const px = 8;
  const c = document.createElement('canvas');
  c.width = Math.round(sx * px);
  c.height = Math.round(sz * px);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4a4e55';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  // Bays 2.5 m wide and 5 m deep along the longer side, with 6 m aisles between double rows.
  const long = c.width >= c.height;
  const L = long ? sx : sz;
  const D = long ? sz : sx;
  const line = (a: number, b: number, a2: number, b2: number) => {
    ctx.beginPath();
    if (long) {
      ctx.moveTo(a * px, b * px);
      ctx.lineTo(a2 * px, b2 * px);
    } else {
      ctx.moveTo(b * px, a * px);
      ctx.lineTo(b2 * px, a2 * px);
    }
    ctx.stroke();
  };
  for (let row = 2; row + 10 <= D; row += 16) {
    for (let x = 2; x <= L - 2; x += 2.5) line(x, row, x, row + 10);
    line(2, row + 5, L - 2, row + 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Facilities drawn in the scene: car park surfaces, and a marker over every facility. */
export class FacilityLayer {
  readonly group = new THREE.Group();
  private readonly markers = new Map<Facility, THREE.Sprite>();
  private focus: Set<Facility> | null = null;
  private shown = true;
  private kinds: Set<FacilityKind> | null = null;

  constructor(readonly list: readonly Facility[]) {
    this.group.name = 'facilities';
    const lots = new THREE.Group();
    lots.name = 'car-parks';
    for (const f of list) {
      if (f.kind === 'parking' && f.size) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(f.size[0], f.size[1]), new THREE.MeshStandardMaterial({ map: lotTexture(f.size[0], f.size[1]), roughness: 0.95 }));
        m.rotation.x = -Math.PI / 2;
        m.position.set(f.x, 0.02, f.z);
        m.receiveShadow = true;
        lots.add(m);
      }
      const { tex, aspect } = markerTexture(f);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, sizeAttenuation: false, transparent: true }));
      const h = HEIGHT[f.kind];
      sprite.scale.set(h * aspect, h, 1);
      sprite.center.set(0.5, 0);
      // Gates and car parks stand clear of the ground; the others sit on their floor.
      sprite.position.set(f.x, f.y + (f.kind === 'gate' || f.kind === 'parking' ? 6 : 2.5), f.z);
      sprite.renderOrder = 20;
      sprite.userData.facility = f;
      this.markers.set(f, sprite);
      this.group.add(sprite);
    }
    this.group.add(lots);
  }

  /** Show every marker, or (for a seat) only the ones nearest it, drawn larger. */
  setFocus(near: Facility[] | null): void {
    this.focus = near ? new Set(near) : null;
    this.update();
  }

  /** Only these kinds are marked (null: every kind). */
  setKinds(kinds: FacilityKind[] | null): void {
    this.kinds = kinds ? new Set(kinds) : null;
    this.update();
  }

  setShown(shown: boolean): void {
    this.shown = shown;
    this.update();
  }

  private update(): void {
    for (const [f, s] of this.markers) {
      s.visible = this.shown && (!this.focus || this.focus.has(f)) && (!this.kinds || this.kinds.has(f.kind));
      const big = this.focus?.has(f) ? 1.4 : 1;
      const h = HEIGHT[f.kind] * big;
      const aspect = (s.material.map!.image as HTMLCanvasElement).width / 76;
      s.scale.set(h * aspect, h, 1);
    }
  }
}
