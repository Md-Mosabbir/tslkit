/**
 * Reads the TSL node graph out of the materials on an object: every node
 * material slot that is set (colorNode, emissiveNode, positionNode, ...) and
 * every node feeding into it. Nodes shared between slots appear once.
 */
import type { Material, Mesh, Node, Object3D } from "three/webgpu";

export type GraphNode = {
  id: string;
  /** Class name without the "Node" suffix, e.g. "Operator", "Attribute". */
  kind: string;
  /** What it does: the operator, method, attribute name or value. */
  detail: string;
  /** Column, counted from the material (0) leftwards. */
  depth: number;
  root?: boolean;
};

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  /** The input it feeds, e.g. "aNode", "colorNode". */
  label: string;
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  materials: number;
}

const SLOTS = [
  "colorNode",
  "emissiveNode",
  "normalNode",
  "positionNode",
  "opacityNode",
  "roughnessNode",
  "metalnessNode",
  "alphaTestNode",
  "outputNode",
  "fragmentNode",
  "vertexNode",
] as const;

type AnyNode = Node &
  Record<string, unknown> & { _getChildren(): { property: string; index?: number; childNode: Node }[] };

function fmt(v: unknown): string {
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : v.toFixed(3).replace(/0+$/, "");
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    if ("isColor" in o) return `#${(o as unknown as { getHexString(): string }).getHexString()}`;
    if ("isVector3" in o || "isVector2" in o || "isVector4" in o)
      return `(${["x", "y", "z", "w"]
        .filter((k) => k in o)
        .map((k) => fmt(o[k]))
        .join(", ")})`;
  }
  return "";
}

function describe(n: AnyNode): { kind: string; detail: string } {
  const kind = String((n as { type?: string }).type ?? n.constructor.name).replace(/Node$/, "") || "Node";
  const detail =
    (typeof n.op === "string" && n.op) ||
    (typeof n.method === "string" && n.method) ||
    (typeof n._attributeName === "string" && n._attributeName) ||
    (typeof n.components === "string" && `.${n.components}`) ||
    (typeof n.name === "string" && n.name) ||
    ("value" in n ? fmt(n.value) : "") ||
    "";
  return { kind, detail };
}

export function readGraph(root: Object3D | null, limit = 400): Graph {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const ids = new Map<object, string>();
  const seenMats = new Set<Material>();
  if (!root) return { nodes, edges, materials: 0 };

  const visit = (n: AnyNode, depth: number): string => {
    const known = ids.get(n);
    if (known) {
      const g = nodes.find((x) => x.id === known)!;
      g.depth = Math.max(g.depth, depth);
      return known;
    }
    const id = `n${ids.size}`;
    ids.set(n, id);
    nodes.push({ id, depth, ...describe(n) });
    if (nodes.length > limit) return id;
    for (const { property, index, childNode } of n._getChildren()) {
      const child = visit(childNode as AnyNode, depth + 1);
      edges.push({
        id: `${child}-${id}-${property}${index ?? ""}`,
        source: child,
        target: id,
        label: property.replace(/Node$/, ""),
      });
    }
    return id;
  };

  root.traverse((o) => {
    const mats = ([] as Material[]).concat((o as Mesh).material ?? []);
    for (const m of mats) {
      if (!m || seenMats.has(m) || !(m as { isNodeMaterial?: boolean }).isNodeMaterial) continue;
      const slots = SLOTS.filter((s) => (m as unknown as Record<string, unknown>)[s]);
      if (!slots.length) continue;
      seenMats.add(m);
      const mid = `m${seenMats.size}`;
      nodes.push({ id: mid, kind: m.type.replace(/NodeMaterial$/, " material"), detail: m.name, depth: 0, root: true });
      for (const s of slots) {
        const child = visit((m as unknown as Record<string, AnyNode>)[s]!, 1);
        edges.push({ id: `${child}-${mid}-${s}`, source: child, target: mid, label: s.replace(/Node$/, "") });
      }
    }
  });
  return { nodes, edges, materials: seenMats.size };
}
