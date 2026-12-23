/**
 * A Clinker: a grumpy old furnace bot from the Tanglewood (iron barrel body,
 * a chimney, thick cross eyebrows, no eyes, a glowing grate for a mouth and a
 * cannon arm). Model and pose only; the AI stays in the game.
 * Ported from frameslice island/woods.ts.
 *
 * States: 'move' (cross, idle or waddling), 'wind' (charging a shot, set
 * stateT 0..0.7), 'recoil' (just fired, stateT 0..0.35), 'calm' (cooled down).
 */
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from "three/webgpu";

const std = (
  color: number,
  rough = 0.6,
  extra: Partial<{ emissive: number; emissiveIntensity: number; metalness: number }> = {},
) => {
  const m = new MeshStandardMaterial({ color, roughness: rough, metalness: extra.metalness ?? 0 });
  if (extra.emissive !== undefined) {
    m.emissive = new Color(extra.emissive);
    m.emissiveIntensity = extra.emissiveIntensity ?? 1;
  }
  return m;
};
const part = (geo: BufferGeometry, m: MeshStandardMaterial | MeshBasicMaterial, shadow = true) => {
  const x = new Mesh(geo, m);
  x.castShadow = shadow;
  return x;
};

const IRON = std(0x5d5a66, 0.45, { metalness: 0.15 });
const IRON_DARK = std(0x3a3842, 0.55);
const COPPER = std(0xc07a45, 0.4, { metalness: 0.2 });
const BROW = std(0x241f1d, 0.6);

// ---- the anger mark -------------------------------------------------------

let angerTex: CanvasTexture | null = null;
/** Four short curved strokes, the classic cross-popping-vein mark. */
function angerMark(): CanvasTexture {
  if (angerTex) return angerTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.lineCap = "round";
  for (const [w, col] of [
    [22, "#ffffff"],
    [12, "#e0362b"],
  ] as const) {
    g.lineWidth = w;
    g.strokeStyle = col;
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI / 2) + Math.PI / 4;
      const cx = 64 + Math.cos(a) * 34;
      const cy = 64 + Math.sin(a) * 34;
      g.beginPath();
      g.arc(cx, cy, 22, a + Math.PI * 0.62, a + Math.PI * 1.38);
      g.stroke();
    }
  }
  angerTex = new CanvasTexture(c);
  angerTex.colorSpace = SRGBColorSpace;
  return angerTex;
}

// ---- a Clinker ------------------------------------------------------------

export type ClinkerState = "move" | "wind" | "recoil" | "calm";

export class Clinker {
  readonly root = new Group();
  readonly body = new Group();
  readonly pos = new Vector3();
  face = 0;
  state: ClinkerState = "move";
  /** Seconds in the current state (drives the wind-up and recoil). */
  stateT = 0;
  /** Walk cycle phase; advance it while moving. */
  walk = 0;
  readonly radius = 0.7;
  private readonly browL = new Group();
  private readonly browR = new Group();
  private readonly glow: MeshStandardMaterial;
  private readonly grate: MeshStandardMaterial;
  private readonly ember: MeshStandardMaterial;
  private readonly mark: Sprite;
  private readonly barrel = new Group();
  readonly muzzle = new Object3D();
  private readonly phase = Math.random() * 10;

  constructor(tint = 0x8a5a4a) {
    this.glow = std(0xffb15a, 0.4, { emissive: 0xff7a1f, emissiveIntensity: 0.6 });
    this.grate = std(0xffa040, 0.5, { emissive: 0xff6a1a, emissiveIntensity: 1.2 });
    this.ember = std(0xffc070, 0.5, { emissive: 0xff8a2a, emissiveIntensity: 1.5 });
    const shell = std(tint, 0.45, { metalness: 0.15 });
    const b = this.body;

    // Chunky feet and short legs.
    for (const s of [-1, 1]) {
      const foot = part(new BoxGeometry(0.34, 0.18, 0.46), IRON_DARK);
      foot.position.set(s * 0.3, 0.09, 0.05);
      const leg = part(new CylinderGeometry(0.1, 0.12, 0.3, 8), IRON_DARK);
      leg.position.set(s * 0.3, 0.3, 0);
      b.add(foot, leg);
    }
    // The furnace barrel, banded and riveted.
    const barrel = part(new CylinderGeometry(0.56, 0.62, 0.9, 14), shell);
    barrel.position.y = 0.88;
    b.add(barrel);
    for (const y of [0.56, 1.2]) {
      const band = part(new TorusGeometry(0.6, 0.045, 6, 22), COPPER);
      band.rotation.x = Math.PI / 2;
      band.position.y = y;
      b.add(band);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const rv = part(new SphereGeometry(0.035, 6, 4), COPPER, false);
        rv.position.set(Math.sin(a) * 0.64, y, Math.cos(a) * 0.64);
        b.add(rv);
      }
    }
    // The grate mouth: a dark slot with glowing bars.
    const slot = part(new BoxGeometry(0.46, 0.22, 0.12), IRON_DARK, false);
    slot.position.set(0, 0.84, 0.55);
    b.add(slot);
    for (let i = 0; i < 4; i++) {
      const bar = part(new BoxGeometry(0.07, 0.15, 0.04), this.grate, false);
      bar.position.set(-0.15 + i * 0.1, 0.84, 0.615);
      b.add(bar);
    }
    // Dome head and chimney.
    const dome = part(new SphereGeometry(0.56, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), shell);
    dome.position.y = 1.32;
    dome.scale.y = 0.75;
    const cap = part(new CylinderGeometry(0.1, 0.12, 0.5, 8), IRON_DARK);
    cap.position.set(0.16, 1.82, -0.2);
    const tip = part(new CylinderGeometry(0.13, 0.11, 0.08, 8), this.ember, false);
    tip.position.set(0.16, 2.1, -0.2);
    b.add(dome, cap, tip);
    // Thick cross brows, low and tilted in. No eyes.
    const browGeo = new BoxGeometry(0.28, 0.08, 0.07);
    this.browL.add(part(browGeo, BROW, false));
    this.browR.add(part(browGeo, BROW, false));
    this.browL.position.set(-0.17, 1.47, 0.46);
    this.browR.position.set(0.17, 1.47, 0.46);
    this.browL.rotation.x = this.browR.rotation.x = -0.35;
    b.add(this.browL, this.browR);
    // Mitt on the left.
    const shoulderL = part(new SphereGeometry(0.16, 10, 8), COPPER);
    shoulderL.position.set(-0.66, 1.02, 0);
    const mitt = part(new SphereGeometry(0.2, 10, 8), IRON_DARK);
    mitt.position.set(-0.74, 0.7, 0.12);
    mitt.scale.set(1, 1.1, 0.9);
    b.add(shoulderL, mitt);
    // The cannon on the right.
    const shoulderR = part(new SphereGeometry(0.18, 10, 8), COPPER);
    shoulderR.position.set(0.66, 1.02, 0);
    b.add(shoulderR);
    this.barrel.position.set(0.76, 0.95, 0.05);
    const tube = part(new CylinderGeometry(0.15, 0.18, 0.72, 12), IRON);
    tube.rotation.x = Math.PI / 2;
    tube.position.z = 0.22;
    const lip = part(new TorusGeometry(0.16, 0.045, 6, 14), COPPER);
    lip.position.z = 0.58;
    const hot = part(new CylinderGeometry(0.11, 0.11, 0.02, 12), this.glow, false);
    hot.rotation.x = Math.PI / 2;
    hot.position.z = 0.57;
    this.muzzle.position.z = 0.75;
    this.barrel.add(tube, lip, hot, this.muzzle);
    b.add(this.barrel);
    // The anger mark over the head.
    this.mark = new Sprite(new SpriteMaterial({ map: angerMark(), transparent: true }));
    this.mark.scale.set(0.42, 0.42, 1);
    this.mark.position.set(0.42, 1.95, 0.2);
    b.add(this.mark);

    this.root.add(b);
    this.pose(0);
  }

  /** One animation step: waddle at `speed`, glow and brows for the current `state`. */
  pose(t: number, speed = 0): void {
    const b = this.body;
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.face;
    const calm = this.state === "calm";
    this.mark.visible = !calm;
    // Stomping waddle.
    const step = Math.sin(this.walk);
    b.position.y = speed > 0.1 ? Math.abs(step) * 0.07 : 0;
    b.rotation.z = speed > 0.1 ? step * 0.06 : 0;
    b.position.z = 0;
    b.rotation.x = 0;
    let glow = 0.6;
    let brow = calm ? 0.05 : -0.42;
    if (this.state === "wind") {
      const k = Math.min(1, this.stateT / 0.7);
      glow = 0.6 + k * 3.5;
      brow = -0.6;
      b.position.x = Math.sin(t * 60) * 0.025 * k; // shaking with effort
      b.rotation.x = -0.08 * k;
    } else {
      b.position.x = 0;
    }
    if (this.state === "recoil") {
      const k = 1 - this.stateT / 0.35;
      b.position.z = -0.25 * k;
      b.rotation.x = 0.12 * k;
      glow = 2 * k;
    }
    if (calm) {
      glow = 0.15;
      b.position.y = -0.05;
      b.rotation.x = 0.1;
    }
    this.glow.emissiveIntensity = glow;
    this.grate.emissiveIntensity = calm ? 0.25 : 1.1 + Math.sin(t * 6 + this.phase) * 0.3 + glow * 0.2;
    this.ember.emissiveIntensity = calm ? 0.3 : 1.5;
    // Brows: inner ends down when cross, flat when calm.
    this.browL.rotation.z = brow;
    this.browR.rotation.z = -brow;
    this.browL.position.y = this.browR.position.y = calm ? 1.5 : 1.45;
    // The barrel tips up a little when aiming.
    this.barrel.rotation.x = this.state === "wind" ? -0.35 : this.state === "recoil" ? -0.5 : -0.1;
    if (!calm) {
      const s = 0.42 * (1 + Math.max(0, Math.sin(t * 7 + this.phase)) * 0.15);
      this.mark.scale.set(s, s, 1);
    }
  }
}
