/**
 * Runs playground code in the browser. The code is plain JavaScript with ES
 * imports from "three/webgpu", "three/tsl" and "@/tslkit/..."; `scene` (a
 * Group shown in the viewport) and `onFrame((t, dt) => ...)` are in scope.
 */
import * as THREE from "three/webgpu";
import * as TSL from "three/tsl";
import { Group } from "three/webgpu";
import { REGISTRY_MODULES } from "@/generated/modules";
import type { Preview } from "./previews";

const MODULES: Record<string, Record<string, unknown>> = {
  three: THREE as unknown as Record<string, unknown>,
  "three/webgpu": THREE as unknown as Record<string, unknown>,
  "three/tsl": TSL as unknown as Record<string, unknown>,
  ...REGISTRY_MODULES,
};

/** Rewrites ES imports into lookups in MODULES; drops type-only imports. */
export function transform(code: string): string {
  return code
    .replace(/^\s*import\s+type\s[^;]*;?\s*$/gm, "")
    .replace(/^\s*import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["'];?/gm, (_, names: string, mod: string) => {
      const list = names
        .split(",")
        .map((n) => n.trim())
        .filter((n) => n && !n.startsWith("type "))
        .map((n) => n.replace(/\s+as\s+/, ": "));
      return `const { ${list.join(", ")} } = __import(${JSON.stringify(mod)});`;
    })
    .replace(
      /^\s*import\s*\*\s*as\s+(\w+)\s+from\s*["']([^"']+)["'];?/gm,
      (_, ns: string, mod: string) => `const ${ns} = __import(${JSON.stringify(mod)});`,
    );
}

export function run(code: string): Preview {
  const scene = new Group();
  const frames: ((t: number, dt: number) => void)[] = [];
  const onFrame = (fn: (t: number, dt: number) => void) => void frames.push(fn);
  const __import = (mod: string) => {
    const m = MODULES[mod];
    if (!m) throw new Error(`Unknown module "${mod}". Use three/webgpu, three/tsl or an @/tslkit/... path.`);
    return m;
  };
  const fn = new Function("scene", "onFrame", "__import", `"use strict";\n${transform(code)}`);
  fn(scene, onFrame, __import);
  return {
    object: scene,
    update: frames.length ? (t, dt) => frames.forEach((f) => f(t, dt)) : undefined,
  };
}

export const MODULE_NAMES = Object.keys(MODULES);
