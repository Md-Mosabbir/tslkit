/**
 * Starting points for the shader editor. Each one is a plain graph, so it is
 * also an example of the JSON people (and agents) can paste in.
 */
import { DEFAULT_GRAPH, edgeId, type GNode, type ShaderGraph } from "./shader-graph";

type N = [id: string, type: string, x: number, y: number, params?: GNode["params"]];

/** Nodes as tuples, wires as "source.socket>target.socket". */
function graph(nodes: N[], wires: string[]): ShaderGraph {
  return {
    nodes: nodes.map(([id, type, x, y, params]) => ({ id, type, position: { x, y }, ...(params ? { params } : {}) })),
    edges: wires.map((w) => {
      const [from, to] = w.split(">") as [string, string];
      const [source, sourceHandle] = from.split(".") as [string, string];
      const [target, targetHandle] = to.split(".") as [string, string];
      return { id: edgeId({ source, sourceHandle, target, targetHandle }), source, sourceHandle, target, targetHandle };
    }),
  };
}

export interface Example {
  id: string;
  title: string;
  description: string;
  graph: ShaderGraph;
}

export const EXAMPLES: Example[] = [
  {
    id: "rim-glow",
    title: "Rim glow",
    description: "The model's colour, glowing orange at the edges, with a slow breathing wobble.",
    graph: DEFAULT_GRAPH,
  },
  {
    id: "lava",
    title: "Lava",
    description: "Slow-moving fractal noise through a dark-red to yellow ramp; the hottest parts glow.",
    graph: graph(
      [
        ["pos", "position", -1000, 0],
        ["time", "time", -1000, 140, { speed: 0.15 }],
        ["drift", "add", -760, 40],
        ["fbm", "fbm", -520, 20, { "in.scale": 2, "in.octaves": 5 }],
        ["ramp", "ramp", -250, -80, { a: "#1a0500", b: "#c2280a", c: "#ffb703" }],
        ["heat", "smoothstep", -250, 180, { "in.lo": 0.55, "in.hi": 0.9 }],
        ["glow", "scale", 30, 120],
        ["out", "output", 300, 0],
      ],
      [
        "pos.out>drift.a",
        "time.out>drift.b",
        "drift.out>fbm.p",
        "fbm.out>ramp.t",
        "fbm.out>heat.x",
        "ramp.out>glow.v",
        "heat.out>glow.s",
        "ramp.out>out.color",
        "glow.out>out.emissive",
      ],
    ),
  },
  {
    id: "hologram",
    title: "Hologram",
    description: "Dark glass with cyan scan lines that climb the model and a bright fresnel rim.",
    graph: graph(
      [
        ["wp", "worldPosition", -1100, 0],
        ["split", "split", -860, 0],
        ["time", "time", -860, 200, { speed: 0.3 }],
        ["climb", "add", -620, 60],
        ["lines", "stripes", -380, 40, { "in.count": 30, "in.width": 0.45 }],
        ["dim", "mul", -140, 40, { "in.b": 0.35 }],
        ["fresnel", "fresnel", -380, 240, { "in.power": 2.5 }],
        ["sum", "add", 100, 120],
        ["cyan", "color", 100, -60, { value: "#3ee6ff" }],
        ["glow", "scale", 340, 40],
        ["glass", "color", 340, -140, { value: "#0b1a24" }],
        ["out", "output", 600, 0, { "in.roughness": 0.3 }],
      ],
      [
        "wp.out>split.v",
        "split.y>climb.a",
        "time.out>climb.b",
        "climb.out>lines.x",
        "lines.out>dim.a",
        "dim.out>sum.a",
        "fresnel.out>sum.b",
        "cyan.out>glow.v",
        "sum.out>glow.s",
        "glass.out>out.color",
        "glow.out>out.emissive",
      ],
    ),
  },
  {
    id: "cells",
    title: "Cells",
    description: "Voronoi cells in slate blues, glossy in the middle of each cell and matte at the seams.",
    graph: graph(
      [
        ["pos", "position", -800, 0],
        ["cells", "voronoi", -560, 0, { "in.scale": 3 }],
        ["ramp", "ramp", -260, -80, { a: "#e0e1dd", b: "#415a77", c: "#0d1b2a" }],
        ["rough", "remap", -260, 160, { "in.outLo": 0.15, "in.outHi": 0.9 }],
        ["out", "output", 60, 0],
      ],
      ["pos.out>cells.p", "cells.out>ramp.t", "cells.out>rough.x", "ramp.out>out.color", "rough.out>out.roughness"],
    ),
  },
  {
    id: "toon",
    title: "Toon bands",
    description: "The model's own colour in two flat bands, lit from one fixed direction.",
    graph: graph(
      [
        ["normal", "normal", -900, 0],
        ["light", "combine", -900, 140, { "in.x": 0.4, "in.y": 1, "in.z": 0.3 }],
        ["dir", "normalize", -660, 140],
        ["lit", "dot", -420, 40],
        ["band", "step", -180, 60, { "in.edge": 0.35 }],
        ["base", "base", -420, -160],
        ["shade", "scale", -180, -100, { "in.s": 0.45 }],
        ["mix", "mix", 80, -40],
        ["out", "output", 340, 0, { "in.roughness": 1 }],
      ],
      [
        "light.out>dir.v",
        "normal.out>lit.a",
        "dir.out>lit.b",
        "lit.out>band.x",
        "base.out>shade.v",
        "shade.out>mix.a",
        "base.out>mix.b",
        "band.out>mix.t",
        "mix.out>out.color",
      ],
    ),
  },
  {
    id: "grid",
    title: "Blueprint grid",
    description: "Thin white lines on a deep blue, from the model's UVs.",
    graph: graph(
      [
        ["uv", "uv", -700, 0],
        ["grid", "grid", -460, 0, { "in.scale": 12, "in.width": 0.05 }],
        ["paper", "color", -460, -160, { value: "#123a7a" }],
        ["ink", "color", -460, 160, { value: "#e8f1ff" }],
        ["mix", "mix", -180, 0],
        ["out", "output", 100, 0],
      ],
      ["uv.out>grid.uv", "paper.out>mix.a", "ink.out>mix.b", "grid.out>mix.t", "mix.out>out.color"],
    ),
  },
];
