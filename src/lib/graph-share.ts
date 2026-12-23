/**
 * Shader graphs in URLs: JSON, deflated, then base64url, in the hash
 * (#g=...), so a link carries the whole graph and no server is involved.
 */
import { DEFS, type ShaderGraph } from "./shader-graph";

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const unb64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function encodeGraph(g: ShaderGraph): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(g));
  return b64url(await pipe(json, new CompressionStream("deflate-raw")));
}

export async function decodeGraph(s: string): Promise<ShaderGraph> {
  const json = new TextDecoder().decode(await pipe(unb64url(s), new DecompressionStream("deflate-raw")));
  return parseGraph(json);
}

/** Parses and checks a graph from JSON text. Throws with a readable message. */
export function parseGraph(text: string): ShaderGraph {
  let g: unknown;
  try {
    g = JSON.parse(text);
  } catch {
    throw new Error("That isn't JSON.");
  }
  const graph = g as ShaderGraph;
  if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges))
    throw new Error('A graph is { "nodes": [...], "edges": [...] }.');
  const unknown = graph.nodes.find((n) => !DEFS[n.type]);
  if (unknown) throw new Error(`Unknown node type “${unknown.type}”.`);
  if (!graph.nodes.some((n) => n.type === "output")) throw new Error("The graph needs a Material output node.");
  const ids = new Set(graph.nodes.map((n) => n.id));
  graph.edges = graph.edges.filter((e) => ids.has(e.source) && ids.has(e.target));
  return graph;
}
