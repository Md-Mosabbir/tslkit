/**
 * Small held or found things from Beacon Island's quests: Moss's watering
 * can, Tock's sea glass, the spark core, the lighthouse lens and a gear.
 * Ported from frameslice island/landmarks.ts.
 */
import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
  type ColorRepresentation,
} from "three/webgpu";

export type ItemKind = "can" | "glass" | "core" | "lens" | "gear";
export const ITEM_KINDS: readonly ItemKind[] = ["can", "glass", "core", "lens", "gear"];

/** Small held or found things. */
export function makeItem(kind: ItemKind, variant = 0): Group {
  const g = new Group();
  const std = (
    color: ColorRepresentation,
    extra: Partial<{
      emissive: ColorRepresentation;
      emissiveIntensity: number;
      roughness: number;
      transparent: boolean;
      opacity: number;
    }> = {},
  ) => new MeshStandardMaterial({ color, flatShading: true, roughness: 0.5, ...extra });
  switch (kind) {
    case "can": {
      const tin = std(0x6fa3c9, { roughness: 0.35 });
      const body = new Mesh(new CylinderGeometry(0.32, 0.36, 0.55, 10), tin);
      body.position.y = 0.3;
      const spout = new Mesh(new CylinderGeometry(0.04, 0.07, 0.6, 6), tin);
      spout.position.set(0.42, 0.42, 0);
      spout.rotation.z = -1.0;
      const rose = new Mesh(new CylinderGeometry(0.09, 0.05, 0.08, 8), std(0x4f7fa3));
      rose.position.set(0.66, 0.6, 0);
      rose.rotation.z = -1.0;
      const handle = new Mesh(new TorusGeometry(0.2, 0.035, 5, 12, Math.PI), tin);
      handle.position.set(-0.05, 0.58, 0);
      g.add(body, spout, rose, handle);
      break;
    }
    case "glass": {
      const c = [0x7fd6c8, 0x8fb8f0, 0xb6e39a][variant % 3]!;
      const m = new Mesh(
        new OctahedronGeometry(0.22, 0),
        std(c, { emissive: c, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.9 }),
      );
      m.scale.set(1, 0.6, 0.8);
      m.position.y = 0.2;
      g.add(m);
      break;
    }
    case "core": {
      const m = new Mesh(
        new OctahedronGeometry(0.32, 0),
        std(0xffa94d, { emissive: 0xff8a2a, emissiveIntensity: 1.2 }),
      );
      m.position.y = 0.4;
      const ring = new Mesh(
        new TorusGeometry(0.42, 0.03, 4, 20),
        std(0xf2d16b, { emissive: 0xf2d16b, emissiveIntensity: 0.6 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.4;
      g.add(m, ring);
      break;
    }
    case "lens": {
      const m = new Mesh(
        new SphereGeometry(0.28, 14, 8),
        std(0xdff3ff, {
          roughness: 0.05,
          transparent: true,
          opacity: 0.75,
          emissive: 0x9fd8ff,
          emissiveIntensity: 0.3,
        }),
      );
      m.scale.set(1, 1, 0.45);
      m.position.y = 0.3;
      const rim = new Mesh(new TorusGeometry(0.28, 0.04, 5, 18), std(0xd4a84a, { roughness: 0.3 }));
      rim.position.y = 0.3;
      g.add(m, rim);
      break;
    }
    case "gear": {
      const brass = std(0xd4a84a, { roughness: 0.3 });
      const hub = new Mesh(new CylinderGeometry(0.25, 0.25, 0.1, 12), brass);
      hub.rotation.x = Math.PI / 2;
      hub.position.y = 0.3;
      g.add(hub);
      for (let i = 0; i < 8; i++) {
        const t = new Mesh(new BoxGeometry(0.1, 0.12, 0.1), brass);
        const a = (i / 8) * Math.PI * 2;
        t.position.set(Math.cos(a) * 0.3, 0.3 + Math.sin(a) * 0.3, 0);
        t.rotation.z = a;
        g.add(t);
      }
      break;
    }
  }
  g.traverse((o) => {
    if ((o as Mesh).isMesh) (o as Mesh).castShadow = true;
  });
  return g;
}
