/**
 * A template scene: a round meadow of Bruno Simon-style grass with a pond,
 * an oak, a birch and a cherry tree, bushes, white flower tufts, a road
 * running past with a painted board, a banner, a lamp and fireflies at night.
 * Every part is a tslkit component; change the layout here, or take it apart.
 * Call `update(dt)` every frame (wind, fireflies).
 */
import { CircleGeometry, Group, Mesh, MeshStandardNodeMaterial } from "three/webgpu";
import { kitMaterial } from "../lib/kit-material";
import { sharedWind } from "../lib/folio";
import { makeTree, makeBush, makeFlowers } from "../nature/trees";
import { makeGrass } from "../nature/grass";
import { makePond } from "../nature/water";
import { makeFireflies } from "../fx/fireflies";
import { makeRoad } from "../props/road";
import { makeBillboard } from "../props/billboard";
import { makeBanner } from "../props/banner";
import { lampGeometry } from "../props/lamp";

export interface MeadowOptions {
  /** Text on the roadside board. */
  sign?: string | string[];
  /** Radius of the meadow. */
  radius?: number;
}

export function makeMeadow(o: MeadowOptions = {}) {
  const R = o.radius ?? 16;
  const group = new Group();
  group.name = "meadow";

  const ground = new Mesh(new CircleGeometry(R, 64), new MeshStandardNodeMaterial({ color: 0x9bab3c, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const pondAt = { x: -4.5, z: 3.5, r: 3.6 };
  const roadPath: [number, number, number][] = [
    [-R, 0, 10],
    [-4, 0, 9.5],
    [4, 0, 11],
    [R, 0, 9],
  ];
  const road = makeRoad(roadPath, { width: 5, verge: 0.8 });
  group.add(road);

  // No grass in the pond or on the road.
  const roadZ = (x: number) => {
    for (let i = 0; i < roadPath.length - 1; i++) {
      const [x0, , z0] = roadPath[i]!;
      const [x1, , z1] = roadPath[i + 1]!;
      if (x >= x0 && x <= x1) return z0 + ((z1 - z0) * (x - x0)) / (x1 - x0);
    }
    return Infinity;
  };
  const grass = makeGrass({
    size: R * 1.7,
    exclude: (x, z) => Math.hypot(x - pondAt.x, z - pondAt.z) < pondAt.r * 0.95 || Math.abs(z - roadZ(x)) < 3.6,
  });
  group.add(grass);

  const pond = makePond({ radius: pondAt.r });
  pond.mesh.position.set(pondAt.x, 0.03, pondAt.z);
  group.add(pond.mesh);

  const trees: [Parameters<typeof makeTree>[0], number, number, number][] = [
    ["oak", 4, -5, 0.2],
    ["birch", -7, -6, 1.4],
    ["cherry", 8, 4, 2.6],
  ];
  for (const [kind, x, z, ry] of trees) {
    const t = makeTree(kind);
    t.position.set(x, 0, z);
    t.rotation.y = ry;
    group.add(t);
  }
  [
    [1, 5.5, -2],
    [2, -1, -8],
    [3, -9, 0],
    [4, 10, -2],
  ].forEach(([seed, x, z]) => {
    const b = makeBush(seed, 1.6 + (seed! % 2) * 0.6);
    b.position.set(x!, 0, z!);
    group.add(b);
  });
  const flowers = makeFlowers(90, 4, 2);
  flowers.position.set(2, 0, 2);
  group.add(flowers);

  const board = makeBillboard(o.sign ?? ["tslkit", "copy · paste · 3D"], { faceWidth: 4.4, faceHeight: 2.2, faceY: 3 });
  board.group.position.set(-6, 0, 13.5);
  board.group.rotation.y = Math.PI + 0.15;
  group.add(board.group);

  const banner = makeBanner("MEADOW", { height: 3.4, width: 0.8 });
  banner.group.position.set(5, 0, 7.4);
  group.add(banner.group);

  const lamp = new Mesh(lampGeometry(), kitMaterial());
  lamp.position.set(0.5, 0, 7.6);
  lamp.castShadow = true;
  group.add(lamp);

  const fireflies = makeFireflies({ count: 70, span: R * 1.4 });
  group.add(fireflies.mesh);

  return {
    group,
    pond,
    fireflies,
    board,
    update(dt: number) {
      sharedWind.update(dt);
    },
  };
}
