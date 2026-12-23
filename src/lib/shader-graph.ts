/**
 * The shader editor's graph: a catalogue of TSL nodes, a serialisable graph
 * (plain JSON, so people and AI agents can read and write it), and two
 * compilers: one builds a live MeshStandardNodeMaterial, the other writes the
 * same thing as TSL source you can paste into a project.
 */
import { Color, MeshStandardNodeMaterial } from "three/webgpu";
import * as T from "three/tsl";

export type SocketType = "float" | "vec2" | "vec3";

export interface Socket {
  id: string;
  label: string;
  type: SocketType;
  /** Used when nothing is connected: a number, or [r, g, b] / [x, y, z]. */
  fallback?: number | [number, number, number];
}

export interface Param {
  id: string;
  label: string;
  kind: "number" | "color";
  default: number | string;
  min?: number;
  max?: number;
  step?: number;
}

type In<V> = Record<string, V>;
type P = Record<string, number | string>;

export interface BuildContext {
  /** The model's own colour, for the "Model colour" node. */
  base: Node;
}

export interface NodeDef {
  type: string;
  title: string;
  category: "Input" | "Math" | "Vector" | "Pattern" | "Output";
  inputs: Socket[];
  outputs: Socket[];
  params?: Param[];
  build(i: In<Node>, p: P, ctx: BuildContext): In<Node>;
  /** Same as build, as TSL source. Inputs are already expressions. */
  code(i: In<string>, p: P): In<string>;
}

/**
 * A TSL node of any type. The graph's sockets are typed when the user wires
 * them, not by TypeScript, so the compiler works with loose nodes.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;
const tsl = T as unknown as Record<string, (...args: unknown[]) => Node>;

const f = (id: string, label = id, fallback = 0): Socket => ({ id, label, type: "float", fallback });
const v3 = (id: string, label = id, fallback: [number, number, number] = [0, 0, 0]): Socket => ({
  id,
  label,
  type: "vec3",
  fallback,
});
const out = (type: SocketType = "float"): Socket[] => [{ id: "out", label: "", type }];
const num = (n: number | string) => {
  const s = String(Number(n));
  return s.includes(".") || s.includes("e") ? s : `${s}.0`;
};

/** One-input maths, e.g. sin(x). */
function unary(type: string, title: string, fn: keyof typeof T & string): NodeDef {
  return {
    type,
    title,
    category: "Math",
    inputs: [f("x", "x")],
    outputs: out(),
    build: (i) => ({ out: tsl[fn]!(i.x) }),
    code: (i) => ({ out: `${fn}(${i.x})` }),
  };
}

/** Two-input maths as a method, e.g. a.add(b). */
function binary(
  type: string,
  title: string,
  method: "add" | "sub" | "mul" | "div" | "pow" | "max" | "min",
  fb = 0,
): NodeDef {
  return {
    type,
    title,
    category: "Math",
    inputs: [f("a", "a", fb), f("b", "b", fb)],
    outputs: out(),
    build: (i) => ({ out: i.a[method](i.b) }),
    code: (i) => ({ out: `${i.a}.${method}(${i.b})` }),
  };
}

export const NODE_DEFS: NodeDef[] = [
  // ---- inputs
  {
    type: "time",
    title: "Time",
    category: "Input",
    inputs: [],
    outputs: out(),
    params: [{ id: "speed", label: "speed", kind: "number", default: 1, step: 0.1 }],
    build: (_i, p) => ({ out: T.time.mul(Number(p.speed)) }),
    code: (_i, p) => ({ out: `time.mul(${num(p.speed!)})` }),
  },
  {
    type: "uv",
    title: "UV",
    category: "Input",
    inputs: [],
    outputs: out("vec2"),
    build: () => ({ out: T.uv() }),
    code: () => ({ out: "uv()" }),
  },
  {
    type: "position",
    title: "Position",
    category: "Input",
    inputs: [],
    outputs: out("vec3"),
    build: () => ({ out: T.positionLocal }),
    code: () => ({ out: "positionLocal" }),
  },
  {
    type: "worldPosition",
    title: "World position",
    category: "Input",
    inputs: [],
    outputs: out("vec3"),
    build: () => ({ out: T.positionWorld }),
    code: () => ({ out: "positionWorld" }),
  },
  {
    type: "normal",
    title: "Normal",
    category: "Input",
    inputs: [],
    outputs: out("vec3"),
    build: () => ({ out: T.normalWorld }),
    code: () => ({ out: "normalWorld" }),
  },
  {
    type: "base",
    title: "Model colour",
    category: "Input",
    inputs: [],
    outputs: out("vec3"),
    build: (_i, _p, ctx) => ({ out: ctx.base }),
    code: () => ({ out: "baseColor" }),
  },
  {
    type: "float",
    title: "Number",
    category: "Input",
    inputs: [],
    outputs: out(),
    params: [{ id: "value", label: "value", kind: "number", default: 1, step: 0.1 }],
    build: (_i, p) => ({ out: tsl.float(Number(p.value)) }),
    code: (_i, p) => ({ out: `float(${num(p.value!)})` }),
  },
  {
    type: "color",
    title: "Colour",
    category: "Input",
    inputs: [],
    outputs: out("vec3"),
    params: [{ id: "value", label: "colour", kind: "color", default: "#ffc32e" }],
    build: (_i, p) => ({ out: T.color(new Color(String(p.value))) }),
    code: (_i, p) => ({ out: `color("${p.value}")` }),
  },

  // ---- maths
  binary("add", "Add", "add"),
  binary("sub", "Subtract", "sub"),
  binary("mul", "Multiply", "mul", 1),
  binary("div", "Divide", "div", 1),
  binary("pow", "Power", "pow", 1),
  binary("max", "Max", "max"),
  binary("min", "Min", "min"),
  unary("sin", "Sine", "sin"),
  unary("cos", "Cosine", "cos"),
  unary("abs", "Absolute", "abs"),
  unary("fract", "Fraction", "fract"),
  unary("oneMinus", "One minus", "oneMinus"),
  {
    type: "mix",
    title: "Mix",
    category: "Math",
    inputs: [v3("a", "a", [0, 0, 0]), v3("b", "b", [1, 1, 1]), f("t", "t", 0.5)],
    outputs: out("vec3"),
    build: (i) => ({ out: tsl.mix(i.a!, i.b!, i.t!) }),
    code: (i) => ({ out: `mix(${i.a}, ${i.b}, ${i.t})` }),
  },
  {
    type: "smoothstep",
    title: "Smoothstep",
    category: "Math",
    inputs: [f("lo", "edge 0", 0), f("hi", "edge 1", 1), f("x", "x")],
    outputs: out(),
    build: (i) => ({ out: tsl.smoothstep(i.lo!, i.hi!, i.x!) }),
    code: (i) => ({ out: `smoothstep(${i.lo}, ${i.hi}, ${i.x})` }),
  },
  {
    type: "clamp",
    title: "Clamp",
    category: "Math",
    inputs: [f("x", "x"), f("lo", "min", 0), f("hi", "max", 1)],
    outputs: out(),
    build: (i) => ({ out: tsl.clamp(i.x!, i.lo!, i.hi!) }),
    code: (i) => ({ out: `clamp(${i.x}, ${i.lo}, ${i.hi})` }),
  },

  // ---- vectors
  {
    type: "split",
    title: "Split",
    category: "Vector",
    inputs: [v3("v", "vector")],
    outputs: [
      { id: "x", label: "x", type: "float" },
      { id: "y", label: "y", type: "float" },
      { id: "z", label: "z", type: "float" },
    ],
    build: (i) => {
      const v = tsl.vec3(i.v!);
      return { x: v.x, y: v.y, z: v.z };
    },
    code: (i) => ({ x: `vec3(${i.v}).x`, y: `vec3(${i.v}).y`, z: `vec3(${i.v}).z` }),
  },
  {
    type: "combine",
    title: "Combine",
    category: "Vector",
    inputs: [f("x"), f("y"), f("z")],
    outputs: out("vec3"),
    build: (i) => ({ out: tsl.vec3(i.x!, i.y!, i.z!) }),
    code: (i) => ({ out: `vec3(${i.x}, ${i.y}, ${i.z})` }),
  },
  {
    type: "length",
    title: "Length",
    category: "Vector",
    inputs: [v3("v", "vector")],
    outputs: out(),
    build: (i) => ({ out: tsl.length(i.v!) }),
    code: (i) => ({ out: `length(${i.v})` }),
  },
  {
    type: "scale",
    title: "Scale",
    category: "Vector",
    inputs: [v3("v", "vector"), f("s", "by", 1)],
    outputs: out("vec3"),
    build: (i) => ({ out: tsl.vec3(i.v!).mul(i.s!) }),
    code: (i) => ({ out: `vec3(${i.v}).mul(${i.s})` }),
  },

  // ---- patterns
  {
    type: "noise",
    title: "Noise",
    category: "Pattern",
    inputs: [v3("p", "at"), f("scale", "scale", 3)],
    outputs: out(),
    build: (i) => ({ out: tsl.mx_noise_float(tsl.vec3(i.p!).mul(i.scale!)).mul(0.5).add(0.5) }),
    code: (i) => ({ out: `mx_noise_float(vec3(${i.p}).mul(${i.scale})).mul(0.5).add(0.5)` }),
  },
  {
    type: "checker",
    title: "Checker",
    category: "Pattern",
    inputs: [{ id: "uv", label: "uv", type: "vec2" }, f("scale", "scale", 8)],
    outputs: out(),
    build: (i) => ({ out: tsl.checker((i.uv ?? T.uv()).mul(i.scale!)) }),
    code: (i) => ({ out: `checker(${i.uv ?? "uv()"}.mul(${i.scale}))` }),
  },
  {
    type: "stripes",
    title: "Stripes",
    category: "Pattern",
    inputs: [f("x", "x"), f("count", "count", 6), f("width", "width", 0.5)],
    outputs: out(),
    build: (i) => ({ out: tsl.step(tsl.fract(i.x!.mul(i.count!)), i.width!) }),
    code: (i) => ({ out: `step(fract(${i.x}.mul(${i.count})), ${i.width})` }),
  },
  {
    type: "fresnel",
    title: "Fresnel",
    category: "Pattern",
    inputs: [f("power", "power", 2)],
    outputs: out(),
    build: (i) => ({ out: T.normalView.dot(T.positionViewDirection).abs().oneMinus().pow(i.power!) }),
    code: (i) => ({ out: `normalView.dot(positionViewDirection).abs().oneMinus().pow(${i.power})` }),
  },

  // ---- output
  {
    type: "output",
    title: "Material output",
    category: "Output",
    inputs: [
      v3("color", "colour", [0.8, 0.8, 0.8]),
      v3("emissive", "emissive", [0, 0, 0]),
      f("roughness", "roughness", 0.8),
      f("metalness", "metalness", 0),
      f("displace", "displace", 0),
    ],
    outputs: [],
    build: () => ({}),
    code: () => ({}),
  },
];

export const DEFS: Record<string, NodeDef> = Object.fromEntries(NODE_DEFS.map((d) => [d.type, d]));

// ---------------------------------------------------------------- graph

export interface GNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  params?: P;
}

export interface GEdge {
  id: string;
  source: string;
  sourceHandle: string;
  target: string;
  targetHandle: string;
}

export interface ShaderGraph {
  nodes: GNode[];
  edges: GEdge[];
}

export const edgeId = (e: Omit<GEdge, "id">) => `${e.source}.${e.sourceHandle}-${e.target}.${e.targetHandle}`;

const link = (source: string, sourceHandle: string, target: string, targetHandle: string): GEdge => ({
  id: edgeId({ source, sourceHandle, target, targetHandle }),
  source,
  sourceHandle,
  target,
  targetHandle,
});

/** A starting graph: the model's colour mixed towards a glowing rim, with a breathing noise. */
export const DEFAULT_GRAPH: ShaderGraph = {
  nodes: [
    { id: "base", type: "base", position: { x: -620, y: -60 } },
    { id: "rim", type: "color", position: { x: -620, y: 40 }, params: { value: "#ff6a3d" } },
    { id: "fresnel", type: "fresnel", position: { x: -620, y: 160 } },
    { id: "mix", type: "mix", position: { x: -330, y: 0 } },
    { id: "pos", type: "position", position: { x: -900, y: 300 } },
    { id: "noise", type: "noise", position: { x: -620, y: 290 } },
    { id: "time", type: "time", position: { x: -900, y: 420 }, params: { speed: 2 } },
    { id: "sin", type: "sin", position: { x: -620, y: 430 } },
    { id: "mul", type: "mul", position: { x: -330, y: 300 } },
    { id: "glow", type: "scale", position: { x: -330, y: 140 } },
    { id: "amount", type: "float", position: { x: -330, y: 430 }, params: { value: 0.04 } },
    { id: "breathe", type: "mul", position: { x: -60, y: 340 } },
    { id: "out", type: "output", position: { x: 0, y: 40 } },
  ],
  edges: [
    link("base", "out", "mix", "a"),
    link("rim", "out", "mix", "b"),
    link("fresnel", "out", "mix", "t"),
    link("mix", "out", "out", "color"),
    link("rim", "out", "glow", "v"),
    link("fresnel", "out", "glow", "s"),
    link("glow", "out", "out", "emissive"),
    link("pos", "out", "noise", "p"),
    link("time", "out", "sin", "x"),
    link("noise", "out", "mul", "a"),
    link("sin", "out", "mul", "b"),
    link("mul", "out", "breathe", "a"),
    link("amount", "out", "breathe", "b"),
    link("breathe", "out", "out", "displace"),
  ],
};

/** The value typed into an unconnected float socket, if any. */
const typed = (s: Socket, n: GNode) => {
  const v = n.params?.[`in.${s.id}`];
  return s.type === "float" && v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : undefined;
};

function fallbackNode(s: Socket, n: GNode): Node | undefined {
  const t = typed(s, n);
  if (t !== undefined) return tsl.float(t);
  if (s.fallback === undefined) return undefined;
  return Array.isArray(s.fallback) ? tsl.vec3(...s.fallback) : tsl.float(s.fallback);
}

function fallbackCode(s: Socket, n: GNode): string | undefined {
  const t = typed(s, n);
  if (t !== undefined) return `float(${num(t)})`;
  if (s.fallback === undefined) return undefined;
  return Array.isArray(s.fallback) ? `vec3(${s.fallback.map(num).join(", ")})` : `float(${num(s.fallback)})`;
}

const paramsOf = (n: GNode, d: NodeDef): P => ({
  ...Object.fromEntries((d.params ?? []).map((p) => [p.id, p.default])),
  ...n.params,
});

/** Walks back from the output; calls `visit` once per node in dependency order. */
function walk<V>(
  g: ShaderGraph,
  make: (n: GNode, d: NodeDef, inputs: In<V | undefined>) => In<V>,
  fallback: (s: Socket, n: GNode) => V | undefined,
): { output: In<V | undefined> | null } {
  const byId = new Map(g.nodes.map((n) => [n.id, n]));
  const done = new Map<string, In<V>>();
  const busy = new Set<string>();
  const inputsOf = (n: GNode, d: NodeDef): In<V | undefined> => {
    const r: In<V | undefined> = {};
    for (const s of d.inputs) {
      const e = g.edges.find((x) => x.target === n.id && x.targetHandle === s.id);
      const src = e && byId.get(e.source);
      r[s.id] = src ? (eval_(src)?.[e.sourceHandle] ?? fallback(s, n)) : fallback(s, n);
    }
    return r;
  };
  const eval_ = (n: GNode): In<V> | undefined => {
    if (done.has(n.id)) return done.get(n.id);
    if (busy.has(n.id)) throw new Error(`The graph loops back through “${DEFS[n.type]?.title ?? n.type}”.`);
    const d = DEFS[n.type];
    if (!d) return undefined;
    busy.add(n.id);
    const res = make(n, d, inputsOf(n, d));
    busy.delete(n.id);
    done.set(n.id, res);
    return res;
  };
  const outNode = g.nodes.find((n) => n.type === "output");
  return { output: outNode ? inputsOf(outNode, DEFS.output!) : null };
}

/** True when something feeds the output's displace socket. */
function displaced(g: ShaderGraph): boolean {
  const out = g.nodes.find((n) => n.type === "output");
  return !!out && g.edges.some((e) => e.target === out.id && e.targetHandle === "displace");
}

/** Builds the material. Throws on a loop. */
export function buildMaterial(g: ShaderGraph, ctx: BuildContext): MeshStandardNodeMaterial {
  const { output } = walk<Node>(g, (n, d, i) => d.build(i as In<Node>, paramsOf(n, d), ctx), fallbackNode);
  const m = new MeshStandardNodeMaterial();
  m.name = "shaderGraph";
  if (!output) return m;
  m.colorNode = output.color!;
  m.emissiveNode = output.emissive!;
  m.roughnessNode = output.roughness!;
  m.metalnessNode = output.metalness!;
  if (displaced(g)) m.positionNode = T.positionLocal.add(T.normalLocal.mul(output.displace!));
  return m;
}

const TSL_NAMES = [
  "time",
  "uv",
  "positionLocal",
  "positionWorld",
  "normalWorld",
  "normalLocal",
  "normalView",
  "positionViewDirection",
  "float",
  "vec3",
  "color",
  "sin",
  "cos",
  "abs",
  "fract",
  "oneMinus",
  "mix",
  "smoothstep",
  "clamp",
  "length",
  "mx_noise_float",
  "checker",
  "step",
  "attribute",
];

/** The graph as TSL source: one const per node, then the material. */
export function graphToCode(g: ShaderGraph): string {
  const lines: string[] = [];
  let k = 0;
  const { output } = walk<string>(
    g,
    (n, d, i) => {
      const res = d.code(i as In<string>, paramsOf(n, d));
      const named: In<string> = {};
      for (const [key, expr] of Object.entries(res)) {
        if (/^[\w.]+$/.test(expr) || /^(float|color)\([^()]*\)$/.test(expr)) {
          named[key] = expr;
          continue;
        }
        const v = `${n.type}${++k}${key === "out" ? "" : key.toUpperCase()}`;
        lines.push(`const ${v} = ${expr};`);
        named[key] = v;
      }
      return named;
    },
    fallbackCode,
  );
  const used = TSL_NAMES.filter((name) =>
    new RegExp(`(?<![.\\w])${name}\\b`).test(lines.join("\n") + JSON.stringify(output)),
  );
  if (!used.includes("attribute")) used.push("attribute");
  const head = [
    `import { MeshStandardNodeMaterial } from "three/webgpu";`,
    `import { ${[...new Set([...used, "positionLocal", "normalLocal"])].sort().join(", ")} } from "three/tsl";`,
    "",
    `// The model's own colour (vertex colours here; use your material's colour otherwise).`,
    `const baseColor = attribute("color", "vec3");`,
  ];
  const tail = ["", "const material = new MeshStandardNodeMaterial();"];
  if (output) {
    tail.push(`material.colorNode = ${output.color};`);
    tail.push(`material.emissiveNode = ${output.emissive};`);
    tail.push(`material.roughnessNode = ${output.roughness};`);
    tail.push(`material.metalnessNode = ${output.metalness};`);
    if (displaced(g)) tail.push(`material.positionNode = positionLocal.add(normalLocal.mul(${output.displace}));`);
  }
  return [...head, ...lines, ...tail].join("\n");
}
