/**
 * A glowing boost ribbon, ported from Bruno Simon's folio-2025 (MIT, see
 * THIRD_PARTY_NOTICES.md), Trails.js: an open four-sided tube of 32 rings. A
 * 32 x 1 float texture holds the last 32 positions (a new one every 0.4 m)
 * and their alpha, which fades by 0.2 a second; the vertex shader lays each
 * ring at its sample. Colour is his orange, pink and deep-blue gradient,
 * over-bright, shifted by a fresnel term at the tube's sides.
 *
 * From frameslice scene/boost.ts. Move `position` every frame (a car's back
 * corner, a sword tip...), set `alpha` to 1 while it should draw, and call
 * `update(dt)`.
 */
import {
  CylinderGeometry,
  DataTexture,
  FloatType,
  Mesh,
  MeshBasicNodeMaterial,
  RGBAFormat,
  Vector3,
  type Node,
} from "three/webgpu";
import {
  Fn,
  attribute,
  color,
  cross,
  dot,
  float,
  mat3,
  mix,
  modelViewMatrix,
  positionGeometry,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec3,
  vec4,
} from "three/tsl";

const SUBDIVISIONS = 32;
const TEXEL = 1 / SUBDIVISIONS;
const DISTANCE_THROTTLE = 0.4;
const DECAY = 0.2;

// His gradient: 0 orange, 0.5 pink, 1 deep blue.
const gradient = (v: Node<"float">): Node<"vec3"> => {
  const t = v.clamp(0, 1);
  return mix(
    mix(color("#ffb646"), color("#ff347e"), smoothstep(0, 0.5, t)),
    color("#01005f"),
    smoothstep(0.5, 1, t),
  ) as unknown as Node<"vec3">;
};

// His getRotationMatrix: the rotation that takes u onto v.
const rotationBetween = Fn(([u, v]: [Node<"vec3">, Node<"vec3">]) => {
  const c = dot(u, v);
  const axis = cross(u, v).toVar();
  const s = axis.length();
  axis.assign(axis.normalize());
  const t = c.oneMinus();
  return mat3(
    t.mul(axis.x).mul(axis.x).add(c),
    t.mul(axis.x).mul(axis.y).sub(s.mul(axis.z)),
    t.mul(axis.x).mul(axis.z).add(s.mul(axis.y)),
    t.mul(axis.x).mul(axis.y).add(s.mul(axis.z)),
    t.mul(axis.y).mul(axis.y).add(c),
    t.mul(axis.y).mul(axis.z).sub(s.mul(axis.x)),
    t.mul(axis.x).mul(axis.z).sub(s.mul(axis.y)),
    t.mul(axis.y).mul(axis.z).add(s.mul(axis.x)),
    t.mul(axis.z).mul(axis.z).add(c),
  );
});

export class BoostTrail {
  readonly mesh: Mesh;
  /** Where the ribbon starts now, in the parent's space. */
  readonly position = new Vector3();
  /** 1 while boosting; old samples fade on their own. */
  alpha = 1;
  readonly emissive = uniform(3);
  readonly fresnelOffset = uniform(0.25);
  private readonly data = new Float32Array(SUBDIVISIONS * 4);
  private readonly tex: DataTexture;
  private readonly last = new Vector3(Infinity, Infinity, Infinity);

  constructor(thickness = 0.1) {
    const geometry = new CylinderGeometry(thickness, thickness, 1, 4, SUBDIVISIONS, true);
    geometry.rotateY(Math.PI * 0.25);
    geometry.rotateX(-Math.PI * 0.5);
    geometry.translate(0, 0, 0.5);
    geometry.deleteAttribute("uv");
    this.tex = new DataTexture(this.data, SUBDIVISIONS, 1, RGBAFormat, FloatType);
    const tex = this.tex;

    const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    const customNormal = vec3().toVarying();
    const ratio = float(0).toVarying();
    const alpha = float(0).toVarying();
    material.positionNode = Fn(() => {
      ratio.assign(positionGeometry.z.oneMinus());
      const sample = texture(tex, vec2(ratio, 0.5));
      const next = texture(tex, vec2(ratio.add(TEXEL), 0.5)).xyz;
      const direction = next
        .sub(sample.xyz)
        .add(vec3(0, 1e-5, 0))
        .normalize();
      const rot = rotationBetween(direction, vec3(0, 0, -1));
      customNormal.assign(modelViewMatrix.mul(vec4(rot.mul(attribute("normal", "vec3")), 0)).xyz);
      alpha.assign(sample.w);
      return sample.xyz.add(rot.mul(vec3(positionGeometry.x, positionGeometry.y, 0)));
    })();
    material.outputNode = Fn(() => {
      const fresnel = customNormal
        .dot(vec3(0, 0, 1))
        .abs()
        .oneMinus();
      const v = ratio.oneMinus().sub(fresnel.oneMinus().mul(this.fresnelOffset));
      return vec4(gradient(v.oneMinus() as unknown as Node<"float">).mul(this.emissive), ratio.oneMinus().mul(alpha));
    })();
    material.name = "boostTrail";
    this.mesh = new Mesh(geometry, material);
    this.mesh.renderOrder = 1;
    this.mesh.frustumCulled = false;
    this.mesh.name = "boost trail";
  }

  /** His Trails.update for one ribbon. */
  update(dt: number): void {
    const d = this.data;
    if (!Number.isFinite(this.last.x) || this.last.distanceTo(this.position) > 20) {
      for (let i = 0; i < SUBDIVISIONS; i++) d.set([this.position.x, this.position.y, this.position.z, 0], i * 4);
      this.last.copy(this.position);
    }
    if (this.last.distanceTo(this.position) > DISTANCE_THROTTLE) {
      d.copyWithin(4, 0, (SUBDIVISIONS - 1) * 4);
      this.last.copy(this.position);
    }
    for (let i = SUBDIVISIONS - 1; i >= 0; i--) d[i * 4 + 3] = Math.max(d[i * 4 + 3]! - dt * DECAY, 0);
    d.set([this.position.x, this.position.y, this.position.z, this.alpha], 0);
    this.tex.needsUpdate = true;
  }
}
