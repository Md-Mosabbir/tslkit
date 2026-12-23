"use client";

import "@xyflow/react/dist/style.css";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  reconnectEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  useNodeConnections,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DEFS,
  NODE_DEFS,
  edgeId,
  type GNode,
  type NodeDef,
  type ShaderGraph,
  type SocketType,
} from "@/lib/shader-graph";

type Params = Record<string, number | string>;
type NodeData = { type: string; params: Params; setParam: (id: string, key: string, value: number | string) => void };
type FlowNode = Node<NodeData, "shader">;

const SOCKET: Record<SocketType, string> = {
  float: "!bg-neutral-400",
  vec2: "!bg-neutral-600",
  vec3: "!bg-foreground",
};

function ValueField({
  value,
  onChange,
  label,
  step,
}: {
  value: number | string | undefined;
  onChange: (v: string) => void;
  label: string;
  step?: number;
}) {
  return (
    <input
      type="number"
      step={step ?? 0.1}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className="nodrag nowheel h-5 w-16 rounded-sm border bg-background px-1 text-right font-mono text-[11px] tabular-nums focus-visible:outline-1 focus-visible:outline-foreground"
    />
  );
}

const ShaderNode = memo(function ShaderNode({ id, data, selected }: NodeProps<FlowNode>) {
  const def = DEFS[data.type] as NodeDef;
  const incoming = useNodeConnections({ handleType: "target" });
  const connected = new Set(incoming.map((c) => c.targetHandle));
  const isOut = def.type === "output";
  return (
    <div
      className={cn(
        "min-w-40 rounded-md border bg-background text-xs shadow-xs",
        selected ? "border-foreground ring-1 ring-foreground" : "border-border",
      )}
    >
      <div
        className={cn(
          "rounded-t-[5px] border-b px-2.5 py-1.5 font-medium",
          isOut ? "bg-foreground text-background" : "bg-muted",
        )}
      >
        {def.title}
      </div>
      <div className="space-y-1 py-1.5">
        {def.outputs.map((o) => (
          <div key={o.id} className="relative flex h-5 items-center justify-end px-2.5 text-muted-foreground">
            {o.label || o.type}
            <Handle
              type="source"
              id={o.id}
              position={Position.Right}
              className={cn("!size-2.5 !border-2 !border-background", SOCKET[o.type])}
            />
          </div>
        ))}
        {def.params?.map((p) => (
          <label key={p.id} className="flex h-6 items-center justify-between gap-2 px-2.5">
            <span className="text-muted-foreground">{p.label}</span>
            {p.kind === "color" ? (
              <input
                type="color"
                value={String(data.params[p.id] ?? p.default)}
                onChange={(e) => data.setParam(id, p.id, e.target.value)}
                className="nodrag h-5 w-10 cursor-pointer rounded-sm border bg-background"
              />
            ) : (
              <ValueField
                label={p.label}
                step={p.step}
                value={data.params[p.id] ?? p.default}
                onChange={(v) => data.setParam(id, p.id, v)}
              />
            )}
          </label>
        ))}
        {def.inputs.map((s) => (
          <div key={s.id} className="relative flex h-5 items-center justify-between gap-2 px-2.5">
            <Handle
              type="target"
              id={s.id}
              position={Position.Left}
              className={cn("!size-2.5 !border-2 !border-background", SOCKET[s.type])}
            />
            <span>{s.label}</span>
            {s.type === "float" && !connected.has(s.id) ? (
              <ValueField
                label={`${def.title} ${s.label}`}
                value={data.params[`in.${s.id}`] ?? (typeof s.fallback === "number" ? s.fallback : "")}
                onChange={(v) => data.setParam(id, `in.${s.id}`, v)}
              />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
});

const nodeTypes = { shader: ShaderNode };

const CATEGORY_ORDER = ["Input", "Math", "Vector", "Pattern"] as const;

function AddMenu({
  at,
  onPick,
  onClose,
}: {
  at: { x: number; y: number };
  onPick: (type: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector("button")?.focus();
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as globalThis.Node) && onClose();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("pointerdown", down);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);
  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Add node"
      style={{ left: at.x, top: at.y }}
      className="absolute z-20 grid max-h-[70%] w-max grid-cols-2 gap-x-3 overflow-y-auto rounded-md border bg-background p-2 text-xs shadow-md sm:grid-cols-4"
    >
      {CATEGORY_ORDER.map((c) => (
        <div key={c} className="min-w-28">
          <div className="px-2 pt-1 pb-1 text-muted-foreground">{c}</div>
          {NODE_DEFS.filter((d) => d.category === c).map((d) => (
            <button
              key={d.type}
              type="button"
              role="menuitem"
              onClick={() => onPick(d.type)}
              className="block w-full rounded-sm px-2 py-1 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
            >
              {d.title}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

function toFlow(g: ShaderGraph, setParam: NodeData["setParam"]): { nodes: FlowNode[]; edges: Edge[] } {
  return {
    nodes: g.nodes.map((n) => ({
      id: n.id,
      type: "shader",
      position: n.position,
      deletable: n.type !== "output",
      data: { type: n.type, params: n.params ?? {}, setParam },
    })),
    edges: g.edges.map((e) => ({ ...e })),
  };
}

function fromFlow(nodes: FlowNode[], edges: Edge[]): ShaderGraph {
  return {
    nodes: nodes.map((n) => {
      const g: GNode = {
        id: n.id,
        type: n.data.type,
        position: { x: Math.round(n.position.x), y: Math.round(n.position.y) },
      };
      if (Object.keys(n.data.params).length) g.params = n.data.params;
      return g;
    }),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      sourceHandle: e.sourceHandle ?? "out",
      target: e.target,
      targetHandle: e.targetHandle ?? "",
    })),
  };
}

export interface ShaderEditorProps {
  graph: ShaderGraph;
  onChange: (g: ShaderGraph) => void;
  /** Bumped by the parent when it replaces the graph (reset, load). */
  version: number;
}

function Editor({ graph, onChange, version }: ShaderEditorProps) {
  const flow = useReactFlow();
  const box = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; flowX: number; flowY: number } | null>(null);

  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const setParam = useCallback<NodeData["setParam"]>(
    (id, key, value) =>
      setNodes((ns) =>
        ns.map((n) => (n.id === id ? { ...n, data: { ...n.data, params: { ...n.data.params, [key]: value } } } : n)),
      ),
    [setNodes],
  );

  // Load the graph when the parent replaces it.
  const loaded = useRef(-1);
  useEffect(() => {
    if (loaded.current === version) return;
    loaded.current = version;
    const f = toFlow(graph, setParam);
    setNodes(f.nodes);
    setEdges(f.edges);
    requestAnimationFrame(() => flow.fitView({ padding: 0.15 }));
  }, [graph, version, setParam, setNodes, setEdges, flow]);

  // Report every change upwards.
  const report = useRef(onChange);
  useEffect(() => {
    report.current = onChange;
  }, [onChange]);
  useEffect(() => {
    if (loaded.current !== version || !nodes.length) return;
    report.current(fromFlow(nodes, edges));
  }, [nodes, edges, version]);

  // One wire per input: a new connection replaces the old one.
  const onConnect = useCallback(
    (c: Connection) =>
      setEdges((es) =>
        addEdge(
          {
            ...c,
            id: edgeId({
              source: c.source,
              sourceHandle: c.sourceHandle ?? "out",
              target: c.target,
              targetHandle: c.targetHandle ?? "",
            }),
          },
          es.filter((e) => !(e.target === c.target && e.targetHandle === c.targetHandle)),
        ),
      ),
    [setEdges],
  );
  // Drag a wire's end to another socket to move it, or drop it on empty canvas to disconnect.
  const reconnected = useRef(true);
  const onReconnectStart = useCallback(() => void (reconnected.current = false), []);
  const onReconnect = useCallback(
    (old: Edge, c: Connection) => {
      reconnected.current = true;
      setEdges((es) =>
        reconnectEdge(
          old,
          c,
          es.filter((e) => e.id === old.id || !(e.target === c.target && e.targetHandle === c.targetHandle)),
        ),
      );
    },
    [setEdges],
  );
  const onReconnectEnd = useCallback(
    (_: unknown, edge: Edge) => {
      if (!reconnected.current) setEdges((es) => es.filter((e) => e.id !== edge.id));
      reconnected.current = true;
    },
    [setEdges],
  );

  const openMenu = useCallback(
    (clientX: number, clientY: number) => {
      const r = box.current!.getBoundingClientRect();
      const p = flow.screenToFlowPosition({ x: clientX, y: clientY });
      setMenu({
        x: Math.min(clientX - r.left, r.width - 260),
        y: Math.min(clientY - r.top, r.height - 200),
        flowX: p.x,
        flowY: p.y,
      });
    },
    [flow],
  );

  const add = useCallback(
    (type: string) => {
      const at = menu ?? { flowX: 0, flowY: 0 };
      const id = `${type}${Date.now().toString(36)}`;
      setNodes((ns) => [
        ...ns.map((n) => ({ ...n, selected: false })),
        {
          id,
          type: "shader",
          position: { x: at.flowX, y: at.flowY },
          selected: true,
          data: { type, params: {}, setParam },
        },
      ]);
      setMenu(null);
    },
    [menu, setNodes, setParam],
  );

  // Shift+A opens the add menu at the pointer, as in Blender.
  const pointer = useRef({ x: 0, y: 0 });
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.shiftKey && e.key.toLowerCase() === "a" && !(e.target as HTMLElement).closest("input")) {
      e.preventDefault();
      openMenu(pointer.current.x, pointer.current.y);
    }
  };

  const legend = useMemo(
    () =>
      "Drag from a socket to connect · drag a wire's end off to disconnect · Delete removes · Shift+A or right-click adds",
    [],
  );

  return (
    <div
      ref={box}
      className="relative size-full"
      onKeyDown={onKeyDown}
      onPointerMove={(e) => (pointer.current = { x: e.clientX, y: e.clientY })}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onReconnect={onReconnect}
        onReconnectStart={onReconnectStart}
        onReconnectEnd={onReconnectEnd}
        onPaneContextMenu={(e) => {
          e.preventDefault();
          openMenu(e.clientX, e.clientY);
        }}
        deleteKeyCode={["Backspace", "Delete"]}
        defaultEdgeOptions={{ type: "default", style: { strokeWidth: 1.5 } }}
        minZoom={0.15}
        proOptions={{ hideAttribution: true }}
        forceColorMode="light"
      >
        <Background gap={24} size={1} />
        <Controls showInteractive={false} />
      </ReactFlow>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start gap-2 p-2">
        <Button
          size="xs"
          variant="outline"
          className="pointer-events-auto bg-background"
          onClick={() => {
            const r = box.current!.getBoundingClientRect();
            openMenu(r.left + 16, r.top + 40);
          }}
        >
          <PlusIcon /> Add node
        </Button>
        <p className="hidden pt-1 text-[11px] text-muted-foreground xl:block">{legend}</p>
      </div>
      {menu ? <AddMenu at={menu} onPick={add} onClose={() => setMenu(null)} /> : null}
    </div>
  );
}

export default function ShaderEditor(props: ShaderEditorProps) {
  return (
    <ReactFlowProvider>
      <Editor {...props} />
    </ReactFlowProvider>
  );
}
