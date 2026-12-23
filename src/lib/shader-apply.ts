"use client";

/**
 * Puts a shader graph's material on every mesh of an object, and takes it off
 * again. Used by the studio's shader panel and the standalone editor.
 */
import { useEffect, useMemo } from "react";
import { Color, type BufferGeometry, type Material, type Mesh, type Object3D } from "three/webgpu";
import { attribute, uniform } from "three/tsl";
import { buildMaterial, type ShaderGraph } from "@/lib/shader-graph";

/** The model's own colour, as a node, for the "Model colour" input. */
function baseOf(geo: BufferGeometry, m: Material) {
  const c = geo.getAttribute("color");
  if (c) return c.itemSize === 4 ? attribute("color", "vec4").xyz : attribute("color", "vec3");
  const nm = m as Material & { colorNode?: unknown; color?: Color };
  if (nm.colorNode) return nm.colorNode;
  return uniform(nm.color?.clone() ?? new Color(0.8, 0.8, 0.8));
}

/** Each mesh's own material while the shader graph is shown on it. */
const originals = new WeakMap<Mesh, Material>();

/** Puts the built materials on their meshes; returns the undo. */
function swapMaterials(built: Map<Mesh, Material>): () => void {
  for (const [mesh, m] of built) {
    if (!originals.has(mesh)) originals.set(mesh, mesh.material as Material);
    mesh.material = m;
  }
  return () => {
    for (const [mesh, m] of built) {
      m.dispose();
      const own = originals.get(mesh);
      if (own) mesh.material = own;
      originals.delete(mesh);
    }
  };
}

export function useShaderOnModel(object: Object3D | null, graph: ShaderGraph, on: boolean): string | null {
  // Rebuild only when what the graph computes changes, not when a node is dragged.
  const key = useMemo(
    () => JSON.stringify([graph.nodes.map((n) => [n.id, n.type, n.params]), graph.edges.map((e) => e.id)]),
    [graph],
  );
  const built = useMemo(() => {
    if (!object || !on) return null;
    const out = new Map<Mesh, Material>();
    try {
      object.traverse((o) => {
        const mesh = o as Mesh;
        if (!mesh.isMesh || Array.isArray(mesh.material) || !mesh.visible) return;
        const own = originals.get(mesh) ?? (mesh.material as Material);
        out.set(mesh, buildMaterial(graph, { base: baseOf(mesh.geometry, own) }));
      });
      return { out, error: null };
    } catch (e) {
      return { out: null, error: e instanceof Error ? e.message : String(e) };
    }
    // `key` stands for the graph's content, so moving a node doesn't rebuild.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [object, on, key]);
  useEffect(() => (built?.out ? swapMaterials(built.out) : undefined), [built]);
  return built?.error ?? null;
}
