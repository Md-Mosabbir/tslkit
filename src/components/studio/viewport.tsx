"use client";

import { useEffect, useRef, useState } from "react";
import {
  Box3,
  CircleGeometry,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Scene,
  Timer,
  Vector3,
  WebGPURenderer,
  type Object3D,
} from "three/webgpu";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { glowLevel } from "@registry/lib/kit-material";
import type { Preview } from "@/lib/previews";

const DAY = { sky: 0xf4f4f4, ground: 0xe6e6e6, sun: 2.6, hemi: 1.4 };
const NIGHT = { sky: 0x15171c, ground: 0x1d2027, sun: 0.25, hemi: 0.35 };

export interface ViewportProps {
  preview: Preview | null;
  night: boolean;
  spin: boolean;
  /** Bumped to re-frame the camera on the current object. */
  frameKey: number;
}

interface Stage {
  renderer: WebGPURenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  controls: OrbitControls;
  sun: DirectionalLight;
  hemi: HemisphereLight;
  ground: Mesh<CircleGeometry, MeshStandardNodeMaterial>;
  holder: Object3D | null;
  update: Preview["update"];
}

/** True when WebGPU has an adapter or WebGL2 is available. */
async function canDraw(): Promise<boolean> {
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
  try {
    if (gpu && (await gpu.requestAdapter())) return true;
  } catch {
    // fall through to WebGL2
  }
  return !!document.createElement("canvas").getContext("webgl2");
}

function frame(stage: Stage, obj: Object3D, view?: Preview["view"]) {
  const box = new Box3();
  if (view) {
    const [w, h, d] = view.size;
    box.set(new Vector3(-w / 2, 0, -d / 2), new Vector3(w / 2, h, d / 2));
  } else box.setFromObject(obj);
  if (box.isEmpty()) return;
  const size = box.getSize(new Vector3());
  const centre = box.getCenter(new Vector3());
  const r = Math.max(size.x, size.y, size.z) * 0.5 || 1;
  const d = (r / Math.sin((stage.camera.fov * Math.PI) / 360)) * 1.05;
  stage.controls.target.copy(centre);
  stage.camera.position.copy(centre).add(new Vector3(...(view?.from ?? [0.75, 0.45, 1])).normalize().multiplyScalar(d));
  stage.camera.near = d / 100;
  stage.camera.far = d * 20;
  stage.camera.updateProjectionMatrix();
  stage.scene.fog = new Fog(stage.scene.fog?.color ?? new Color(DAY.sky), d * 2.2, d * 6);
  stage.sun.shadow.camera.left = stage.sun.shadow.camera.bottom = -r * 1.6;
  stage.sun.shadow.camera.right = stage.sun.shadow.camera.top = r * 1.6;
  stage.sun.shadow.camera.far = r * 12;
  stage.sun.position.copy(centre).add(new Vector3(r * 2, r * 4, r * 1.5));
  stage.sun.target.position.copy(centre);
  stage.sun.shadow.camera.updateProjectionMatrix();
  stage.ground.scale.setScalar(Math.max(8, r * 6));
  // Far enough below flat things (roads, water) that the floor never z-fights with them.
  stage.ground.position.y = box.min.y - Math.max(0.002, r * 0.004);
}

/** Builds the renderer, scene and controls in `el`. Returns the stage and its teardown. */
function mountStage(el: HTMLElement, onFail: (msg: string) => void): { stage: Stage; teardown: () => void } {
  const renderer = new WebGPURenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  renderer.domElement.className = "block size-full touch-none outline-none";

  const scene = new Scene();
  scene.background = new Color(DAY.sky);
  scene.fog = new Fog(DAY.sky, 30, 80);
  const camera = new PerspectiveCamera(35, 1, 0.1, 500);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.autoRotateSpeed = 0.8;
  const hemi = new HemisphereLight(0xffffff, 0xbfb8ad, DAY.hemi);
  const sun = new DirectionalLight(0xfff4e6, DAY.sun);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(hemi, sun, sun.target);
  const ground = new Mesh(new CircleGeometry(1, 64), new MeshStandardNodeMaterial({ color: DAY.ground, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const s: Stage = { renderer, scene, camera, controls, sun, hemi, ground, holder: null, update: undefined };

  const resize = () => {
    const w = el.clientWidth || 1;
    const h = el.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(el);
  resize();

  const timer = new Timer();
  let alive = true;
  renderer
    .init()
    .then(() => {
      if (!alive) return;
      renderer.setAnimationLoop((now) => {
        timer.update(now);
        s.update?.(timer.getElapsed(), timer.getDelta());
        controls.update();
        renderer.render(scene, camera);
      });
    })
    .catch((e: unknown) => {
      if (alive) onFail(e instanceof Error ? e.message : String(e));
    });
  const teardown = () => {
    alive = false;
    ro.disconnect();
    renderer.setAnimationLoop(null);
    controls.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
  return { stage: s, teardown };
}

export default function Viewport({ preview, night, spin, frameKey }: ViewportProps) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  // Bumped when the stage is built, so the effects below run against it.
  const [ready, setReady] = useState(0);

  // Build the renderer once, if this browser can draw at all.
  useEffect(() => {
    let cancelled = false;
    let teardown: (() => void) | undefined;
    canDraw().then((ok) => {
      if (cancelled) return;
      if (!ok) return setFailed("no WebGPU adapter and no WebGL2");
      const m = mountStage(host.current!, setFailed);
      stage.current = m.stage;
      teardown = m.teardown;
      setReady((r) => r + 1);
    });
    return () => {
      cancelled = true;
      teardown?.();
      stage.current = null;
    };
  }, []);

  // Swap the shown object.
  useEffect(() => {
    const s = stage.current;
    if (!s) return;
    if (s.holder) s.scene.remove(s.holder);
    s.holder = preview?.object ?? null;
    s.update = preview?.update;
    if (s.holder) {
      s.holder.traverse((o) => {
        // Unlit things are light, smoke and lines: no shadow.
        if ((o as Mesh).isMesh && !((o as Mesh).material instanceof MeshBasicNodeMaterial))
          (o as Mesh).castShadow = (o as Mesh).receiveShadow = true;
      });
      s.scene.add(s.holder);
      frame(s, s.holder, preview?.view);
    }
  }, [preview, frameKey, ready]);

  useEffect(() => {
    const s = stage.current;
    if (!s) return;
    const p = night ? NIGHT : DAY;
    (s.scene.background as Color).setHex(p.sky);
    s.scene.fog?.color.setHex(p.sky);
    s.ground.material.color.setHex(p.ground);
    s.sun.intensity = p.sun;
    s.hemi.intensity = p.hemi;
    glowLevel.value = night ? 1 : 0.15;
  }, [night, ready]);

  useEffect(() => {
    if (stage.current) stage.current.controls.autoRotate = spin;
  }, [spin, ready]);

  return (
    <div ref={host} className="relative size-full overflow-hidden bg-muted">
      {failed ? (
        <div role="alert" className="absolute inset-0 flex items-center justify-center p-6">
          <p className="max-w-sm text-center text-pretty text-muted-foreground">
            This browser can’t draw 3D here: it has neither WebGPU nor WebGL2. The code, node and install tabs still
            work. Try a recent Chrome, Edge, Firefox or Safari with hardware acceleration on.
          </p>
        </div>
      ) : null}
    </div>
  );
}
