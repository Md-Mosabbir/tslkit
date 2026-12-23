"use client";

import "@xyflow/react/dist/style.css";
import { useEffect, useMemo } from "react";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  useEdgesState,
  useNodesState,
} from "@xyflow/react";
import type { Graph, GraphNode } from "@/lib/node-graph";
import { cn } from "@/lib/utils";

const COL = 210;
const ROW = 64;

function TslNode({ data }: NodeProps<Node<GraphNode>>) {
  return (
    <div
      className={cn(
        "min-w-36 rounded-md border bg-background px-3 py-2 text-xs shadow-xs",
        data.root ? "border-foreground bg-foreground text-background" : "border-border",
      )}
    >
      <Handle type="target" position={Position.Right} className="!size-1.5 !border-0 !bg-current" />
      <div className="font-medium">{data.kind}</div>
      {data.detail ? (
        <div className={cn("font-mono", data.root ? "opacity-70" : "text-muted-foreground")}>{data.detail}</div>
      ) : null}
      <Handle type="source" position={Position.Left} className="!size-1.5 !border-0 !bg-current" />
    </div>
  );
}

const nodeTypes = { tsl: TslNode };

export default function NodeGraph({ graph }: { graph: Graph }) {
  const laidOut = useMemo(() => {
    const rows = new Map<number, number>();
    const nodes: Node<GraphNode>[] = graph.nodes.map((n) => {
      const r = rows.get(n.depth) ?? 0;
      rows.set(n.depth, r + 1);
      return {
        id: n.id,
        type: "tsl",
        position: { x: -n.depth * COL, y: r * ROW },
        data: n,
        connectable: false,
        deletable: false,
      };
    });
    const edges: Edge[] = graph.edges.map((e) => ({
      ...e,
      type: "smoothstep",
      markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14 },
      labelStyle: { fontSize: 10 },
      labelBgPadding: [4, 2],
      className: "text-muted-foreground",
    }));
    return { nodes, edges };
  }, [graph]);
  // Held in state so nodes can be dragged around (xyflow applies the moves).
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<GraphNode>>(laidOut.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(laidOut.edges);
  useEffect(() => {
    setNodes(laidOut.nodes);
    setEdges(laidOut.edges);
  }, [laidOut, setNodes, setEdges]);

  if (!laidOut.nodes.length) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-sm text-muted-foreground">
        This object uses plain materials, so there is no node graph to show. Props, the jeep and anything built with
        kitMaterial() have one.
      </div>
    );
  }

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      fitView
      fitViewOptions={{ padding: 0.15 }}
      minZoom={0.1}
      proOptions={{ hideAttribution: true }}
      nodesConnectable={false}
      deleteKeyCode={null}
      forceColorMode="light"
    >
      <Background gap={24} size={1} />
      <Controls showInteractive={false} />
    </ReactFlow>
  );
}
