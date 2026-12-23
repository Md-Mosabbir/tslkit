"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  TabsetMaximizeButton,
  Workspace,
  normalizeWorkspaceModel,
  useWorkspaceRef,
  type TabNode,
  type WorkspaceModel,
  type WorkspaceModelInput,
} from "react-resizable-panels";
import {
  BracesIcon,
  CopyIcon,
  LayoutGridIcon,
  Maximize2Icon,
  Minimize2Icon,
  MoonIcon,
  PlayIcon,
  RotateCcwIcon,
  ScanIcon,
  SunIcon,
} from "lucide-react";
import { Color, type BufferGeometry, type Material, type Mesh, type Object3D } from "three/webgpu";
import { attribute, uniform } from "three/tsl";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/logo";
import { PREVIEWS, type Preview } from "@/lib/previews";
import { readGraph } from "@/lib/node-graph";
import { run } from "@/lib/runtime";
import { DEFAULT_GRAPH, buildMaterial, graphToCode, type ShaderGraph } from "@/lib/shader-graph";
import { CATEGORIES, ITEMS, getItem, type Item } from "@registry/manifest";

import Viewport from "./viewport";

const CodeEditor = dynamic(() => import("./code-editor"), { ssr: false });
const NodeGraph = dynamic(() => import("./node-graph"), { ssr: false });
const ShaderEditor = dynamic(() => import("./shader-editor"), { ssr: false });

interface RegistryFile {
  path: string;
  content: string;
}

type PanelKind = "library" | "viewport" | "code" | "play" | "nodes" | "shader" | "use";
type Tab = TabNode<{ kind: PanelKind }>;

const TITLES: Record<PanelKind, string> = {
  library: "Library",
  viewport: "Viewport",
  code: "Code",
  play: "Playground",
  nodes: "Node graph",
  shader: "Shader editor",
  use: "Use it",
};

const tab = (kind: PanelKind): Tab => ({ id: kind, title: TITLES[kind], data: { kind }, disableClose: true });

const DESKTOP: WorkspaceModelInput<{ kind: PanelKind }> = {
  version: 1,
  root: {
    type: "split",
    orientation: "horizontal",
    children: [
      { type: "tabset", size: 15, minWidth: "180px", tabs: [tab("library")] },
      {
        type: "split",
        orientation: "vertical",
        size: 55,
        children: [
          { type: "tabset", size: 62, tabs: [tab("viewport")] },
          { type: "tabset", size: 38, tabs: [tab("shader"), tab("nodes")] },
        ],
      },
      { type: "tabset", size: 30, minWidth: "260px", tabs: [tab("code"), tab("play"), tab("use")] },
    ],
  },
};

const MOBILE: WorkspaceModelInput<{ kind: PanelKind }> = {
  version: 1,
  root: {
    type: "split",
    orientation: "vertical",
    children: [
      { type: "tabset", size: 46, tabs: [tab("viewport")] },
      {
        type: "tabset",
        size: 54,
        tabs: [tab("library"), tab("code"), tab("play"), tab("shader"), tab("nodes"), tab("use")],
        selectedId: "library",
      },
    ],
  },
};

const KINDS = Object.keys(TITLES) as PanelKind[];

/** A saved layout, if it still holds exactly our panels. */
function savedLayout(key: string): WorkspaceModelInput<{ kind: PanelKind }> | null {
  try {
    const m = normalizeWorkspaceModel<{ kind: PanelKind }>(JSON.parse(localStorage.getItem(key) ?? "null"));
    if (!m) return null;
    const ids: string[] = [];
    const walk = (n: WorkspaceModel<{ kind: PanelKind }>["root"]): void =>
      n.type === "split" ? n.children.forEach(walk) : void ids.push(...n.tabs.map((t) => t.id));
    walk(m.root);
    m.floating?.forEach((f) => ids.push(...f.tabs.map((t) => t.id)));
    return ids.length === KINDS.length && KINDS.every((k) => ids.includes(k)) ? m : null;
  } catch {
    return null;
  }
}

type AnyLayout = WorkspaceModelInput<{ kind: PanelKind }> | WorkspaceModel<{ kind: PanelKind }>;
type AnyNode = AnyLayout["root"];

/** The panels on show in a layout: each tabset's selected tab, unless it is collapsed. */
function visibleIn(model: AnyLayout): Set<PanelKind> {
  const seen = new Set<PanelKind>();
  const walk = (n: AnyNode): void => {
    if (n.type === "split") return n.children.forEach(walk);
    if (n.collapsed) return;
    const t = n.tabs.find((x) => x.id === n.selectedId) ?? n.tabs[0];
    if (t) seen.add(t.data.kind);
  };
  walk(model.root);
  model.floating?.forEach((f) => f.tabs.forEach((t) => seen.add(t.data.kind)));
  return seen;
}

function installCommand(name: string) {
  return `npx @md_mosabbir/tslkit add ${name}`;
}

async function copy(text: string, what: string) {
  await navigator.clipboard.writeText(text);
  toast(`Copied ${what}`);
}

// ---------------------------------------------------------------- shared state

interface StudioState {
  item: Item;
  pick: (name: string) => void;
  variant: string;
  setVariant: (v: string) => void;
  night: boolean;
  setNight: (v: boolean) => void;
  spin: boolean;
  setSpin: (v: boolean) => void;
  frameKey: number;
  reframe: () => void;
  preview: Preview | null;
  ran: boolean;
  files: RegistryFile[];
  code: string;
  setCode: (v: string) => void;
  runCode: (src?: string) => void;
  resetCode: () => void;
  error: string | null;
  graph: ShaderGraph;
  graphVersion: number;
  setGraph: (g: ShaderGraph) => void;
  resetGraph: () => void;
  shaderOn: boolean;
  setShaderOn: (v: boolean) => void;
  shaderError: string | null;
  openShaderInPlayground: () => void;
  visible: Set<PanelKind>;
}

const Ctx = createContext<StudioState | null>(null);
const useStudio = () => useContext(Ctx)!;

// ---------------------------------------------------------------- panels

function PanelBar({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-h-9 shrink-0 items-center gap-1 overflow-x-auto border-b px-2 py-1", className)}>
      {children}
    </div>
  );
}

function LibraryPanel() {
  const { item, pick } = useStudio();
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const match = (i: Item) => !query || `${i.title} ${i.name} ${i.description}`.toLowerCase().includes(query);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="p-2">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search components"
          aria-label="Search components"
        />
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <nav className="px-2 pb-6">
          {CATEGORIES.map((c) => {
            const items = ITEMS.filter((i) => i.category === c.id && match(i));
            if (!items.length) return null;
            return (
              <section key={c.id} className="mt-3 first:mt-0">
                <h2 className="px-2 pb-1 text-sm text-muted-foreground">{c.title}</h2>
                <ul>
                  {items.map((i) => (
                    <li key={i.name}>
                      <button
                        type="button"
                        onClick={() => pick(i.name)}
                        aria-current={i.name === item.name ? "page" : undefined}
                        className={cn(
                          "w-full rounded-md px-2 py-1.5 text-left text-[15px] leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground",
                          i.name === item.name ? "bg-foreground text-background" : "hover:bg-muted",
                        )}
                      >
                        {i.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          {ITEMS.every((i) => !match(i)) ? (
            <p className="px-2 pt-4 text-sm text-muted-foreground">Nothing matches “{q}”.</p>
          ) : null}
        </nav>
      </ScrollArea>
    </div>
  );
}

function ViewportPanel() {
  const s = useStudio();
  const def = PREVIEWS[s.item.name];
  return (
    <div className="relative size-full">
      <Viewport preview={s.preview} night={s.night} spin={s.spin} frameKey={s.frameKey} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 lg:p-5">
        <h1 className="text-2xl font-semibold tracking-tight text-balance lg:text-4xl">
          {s.ran ? "Playground" : s.item.title}
        </h1>
        <p className="mt-1 hidden max-w-[60ch] text-sm text-pretty text-muted-foreground sm:block">
          {s.ran ? `Your code, run against tslkit. Reset to go back to ${s.item.title}.` : s.item.description}
        </p>
      </div>
      <div className="absolute top-2 right-2 left-2 flex flex-wrap items-start justify-end gap-1.5">
        {def?.variants && !s.ran ? (
          <div className="mr-auto flex flex-wrap gap-1" role="group" aria-label="Variant">
            {def.variants.map((v) => (
              <Button
                key={v}
                size="xs"
                variant={v === s.variant ? "default" : "outline"}
                onClick={() => s.setVariant(v)}
                className="capitalize"
              >
                {v}
              </Button>
            ))}
          </div>
        ) : null}
        {s.shaderOn ? (
          <span className="flex h-6 items-center rounded-md bg-foreground px-2 text-xs text-background">
            Shader graph on
          </span>
        ) : null}
        <label className="flex h-6 items-center gap-1.5 rounded-md border bg-background px-2 text-xs">
          {s.night ? <MoonIcon className="size-3" /> : <SunIcon className="size-3" />}
          Night
          <Switch checked={s.night} onCheckedChange={s.setNight} size="sm" />
        </label>
        <label className="flex h-6 items-center gap-1.5 rounded-md border bg-background px-2 text-xs">
          Turn
          <Switch checked={s.spin} onCheckedChange={s.setSpin} size="sm" />
        </label>
        <Button size="icon-xs" variant="outline" onClick={s.reframe} aria-label="Reframe">
          <ScanIcon />
        </Button>
      </div>
    </div>
  );
}

function CodePanel() {
  const { files, item } = useStudio();
  const [idx, setIdx] = useState(0);
  const [prevItem, setPrevItem] = useState(item.name);
  if (prevItem !== item.name) {
    setPrevItem(item.name);
    setIdx(0);
  }
  const file = files[idx];
  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelBar>
        {files.map((f, i) => (
          <Button
            key={f.path}
            size="xs"
            variant={i === idx ? "secondary" : "ghost"}
            onClick={() => setIdx(i)}
            className="font-mono"
          >
            {f.path.replace(/^registry\//, "")}
          </Button>
        ))}
        <Button
          size="xs"
          variant="ghost"
          className="ml-auto"
          disabled={!file}
          onClick={() => file && copy(file.content, "the file")}
        >
          <CopyIcon /> Copy
        </Button>
      </PanelBar>
      <div className="min-h-0 flex-1">
        {file ? <CodeEditor key={file.path} value={file.content} readOnly label={file.path} /> : null}
      </div>
    </div>
  );
}

function PlayPanel() {
  const s = useStudio();
  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelBar>
        <Button size="xs" onClick={() => s.runCode()}>
          <PlayIcon /> Run
        </Button>
        <Button size="xs" variant="ghost" onClick={s.resetCode}>
          <RotateCcwIcon /> Reset
        </Button>
        <span className="ml-auto hidden text-xs whitespace-nowrap text-muted-foreground sm:inline">
          Ctrl or ⌘ + Enter runs it
        </span>
      </PanelBar>
      <p className="border-b px-3 py-1.5 text-xs text-pretty text-muted-foreground">
        Import from three/webgpu, three/tsl or any @/tslkit path. Add objects to{" "}
        <code className="font-mono">scene</code>; animate them with{" "}
        <code className="font-mono">onFrame((t, dt) =&gt; …)</code>.
      </p>
      <div className="min-h-0 flex-1">
        <CodeEditor value={s.code} onChange={s.setCode} onRun={() => s.runCode()} label="Playground code" />
      </div>
      {s.error ? (
        <pre
          role="alert"
          className="max-h-28 overflow-auto border-t bg-foreground px-3 py-2 font-mono text-xs whitespace-pre-wrap text-background"
        >
          {s.error}
        </pre>
      ) : null}
    </div>
  );
}

function NodesPanel() {
  const { preview, visible } = useStudio();
  const graph = useMemo(() => (visible.has("nodes") ? readGraph(preview?.object ?? null) : null), [visible, preview]);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelBar>
        <span className="text-xs text-muted-foreground">
          The TSL graph inside this component&apos;s materials. Drag nodes to untangle it; use the shader editor to
          build your own.
        </span>
      </PanelBar>
      <div className="min-h-0 flex-1">{graph ? <NodeGraph graph={graph} /> : null}</div>
    </div>
  );
}

function ShaderPanel() {
  const s = useStudio();
  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelBar>
        <label className="flex h-6 items-center gap-1.5 text-xs whitespace-nowrap">
          <Switch checked={s.shaderOn} onCheckedChange={s.setShaderOn} size="sm" />
          Show on the model
        </label>
        <div className="ml-auto flex items-center gap-1">
          <Button size="xs" variant="ghost" onClick={() => copy(graphToCode(s.graph), "the TSL")}>
            <CopyIcon /> TSL
          </Button>
          <Button size="xs" variant="ghost" onClick={() => copy(JSON.stringify(s.graph, null, 2), "the graph JSON")}>
            <BracesIcon /> JSON
          </Button>
          <Button size="xs" variant="ghost" onClick={s.openShaderInPlayground}>
            <PlayIcon /> Playground
          </Button>
          <Button size="xs" variant="ghost" onClick={s.resetGraph}>
            <RotateCcwIcon /> Reset
          </Button>
        </div>
      </PanelBar>
      {s.shaderError ? (
        <p role="alert" className="border-b bg-foreground px-3 py-1.5 font-mono text-xs text-background">
          {s.shaderError}
        </p>
      ) : null}
      <div className="min-h-0 flex-1">
        <ShaderEditor graph={s.graph} version={s.graphVersion} onChange={s.setGraph} />
      </div>
    </div>
  );
}

function UsePanel() {
  const { item } = useStudio();
  return (
    <div className="h-full overflow-y-auto">
      <div className="space-y-6 p-4 text-sm">
        <div>
          <h2 className="mb-2 font-medium">Add it to your project</h2>
          <div className="flex items-stretch gap-1">
            <code className="min-w-0 flex-1 overflow-x-auto rounded-md border px-3 py-2 font-mono text-xs whitespace-nowrap">
              {installCommand(item.name)}
            </code>
            <Button
              variant="outline"
              size="icon"
              aria-label="Copy install command"
              onClick={() => copy(installCommand(item.name), "the command")}
            >
              <CopyIcon />
            </Button>
          </div>
          <p className="mt-2 text-pretty text-muted-foreground">
            Files go to <code className="font-mono">src/tslkit/</code>
            {item.requires?.length ? <>, along with {item.requires.join(", ")}.</> : "."} You need three 0.187 or later;
            the CLI adds it if it&apos;s missing.
          </p>
        </div>
        <div>
          <h2 className="mb-2 font-medium">Exports</h2>
          <p className="font-mono text-xs leading-relaxed">{item.exports.join(", ")}</p>
        </div>
        <div>
          <h2 className="mb-2 font-medium">Example</h2>
          <pre className="overflow-x-auto rounded-md border p-3 font-mono text-xs leading-relaxed">{item.usage}</pre>
        </div>
        <div>
          <h2 className="mb-2 font-medium">Credit</h2>
          <p className="text-pretty text-muted-foreground">{item.credit}</p>
        </div>
        <div>
          <h2 className="mb-2 font-medium">Add your own</h2>
          <p className="text-pretty text-muted-foreground">
            Made something good? <code className="font-mono">npx @md_mosabbir/tslkit push ./my-thing.ts</code> checks
            the file and opens a pull request that adds it to the library.
          </p>
        </div>
      </div>
    </div>
  );
}

const PANELS: Record<PanelKind, () => React.ReactNode> = {
  library: LibraryPanel,
  viewport: ViewportPanel,
  code: CodePanel,
  play: PlayPanel,
  nodes: NodesPanel,
  shader: ShaderPanel,
  use: UsePanel,
};

const renderTabContent = (t: Tab) => {
  const Panel = PANELS[t.data.kind];
  return <Panel />;
};

const renderTab = (t: Tab, props: React.HTMLAttributes<HTMLElement> & { ref: React.RefCallback<HTMLElement> }) => (
  <div {...props} className={cn(props.className, "studio-tab")}>
    {t.title}
  </div>
);

const renderToolbar = () => (
  <TabsetMaximizeButton className="studio-tool" title={({ isMaximized }) => (isMaximized ? "Restore" : "Maximise")}>
    {({ isMaximized }) =>
      isMaximized ? <Minimize2Icon className="size-3.5" /> : <Maximize2Icon className="size-3.5" />
    }
  </TabsetMaximizeButton>
);

// ---------------------------------------------------------------- shader on the model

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

function useShaderOnModel(object: Object3D | null, graph: ShaderGraph, on: boolean): string | null {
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

// ---------------------------------------------------------------- studio

const GRAPH_KEY = "tslkit:shader-graph";

function loadGraph(): ShaderGraph {
  try {
    const g = JSON.parse(localStorage.getItem(GRAPH_KEY) ?? "null") as ShaderGraph | null;
    return g?.nodes?.length ? g : DEFAULT_GRAPH;
  } catch {
    return DEFAULT_GRAPH;
  }
}

export default function Studio({ initial }: { initial: string }) {
  const [name, setName] = useState(initial);
  const item = getItem(name) ?? ITEMS[0]!;
  const def = PREVIEWS[item.name];
  const [variant, setVariant] = useState(def?.variants?.[0] ?? "");
  const [night, setNight] = useState(false);
  const [spin, setSpin] = useState(true);
  const [frameKey, setFrameKey] = useState(0);
  const [files, setFiles] = useState<RegistryFile[]>([]);
  const [code, setCode] = useState(item.usage);
  const [ran, setRan] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [graph, setGraphState] = useState<ShaderGraph>(loadGraph);
  const [graphVersion, setGraphVersion] = useState(0);
  const [shaderOn, setShaderOn] = useState(false);

  const mobile = useMemo(() => !window.matchMedia("(min-width: 1024px)").matches, []);
  const layoutKey = mobile ? "tslkit:layout:mobile" : "tslkit:layout:desktop";
  const defaultModel = useMemo(() => savedLayout(layoutKey) ?? (mobile ? MOBILE : DESKTOP), [layoutKey, mobile]);
  const workspace = useWorkspaceRef<{ kind: PanelKind }>();
  const [visible, setVisible] = useState<Set<PanelKind>>(() => visibleIn(defaultModel));

  const pick = useCallback((next: string) => {
    const d = PREVIEWS[next];
    setName(next);
    setVariant(d?.variants?.[0] ?? "");
    setRan(null);
    setError(null);
    setCode(getItem(next)?.usage ?? "");
    history.replaceState(null, "", `/c/${next}`);
  }, []);

  // The built-in preview for the current item and variant; items without one run their usage snippet.
  const builtIn = useMemo<Preview | null>(() => {
    try {
      if (def) return def.make(variant || def.variants?.[0] || "");
      return run(item.usage);
    } catch (e) {
      console.error(e);
      return null;
    }
  }, [def, variant, item.usage]);
  const preview = ran ?? builtIn;

  useEffect(() => {
    let live = true;
    fetch(`/r/${item.name}.json`)
      .then((r) => r.json())
      .then((j: { files: RegistryFile[] }) => live && setFiles(j.files))
      .catch(() => live && setFiles([]));
    return () => {
      live = false;
    };
  }, [item.name]);

  const runCode = useCallback(
    (src?: string) => {
      try {
        setRan(run(src ?? code));
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    },
    [code],
  );

  const setGraph = useCallback((g: ShaderGraph) => {
    setGraphState(g);
    try {
      localStorage.setItem(GRAPH_KEY, JSON.stringify(g));
    } catch {
      // storage is a convenience
    }
  }, []);

  const shaderError = useShaderOnModel(preview?.object ?? null, graph, shaderOn);

  // Note which panels can be seen, so hidden ones skip their work.
  const syncVisible = useCallback((model: WorkspaceModel<{ kind: PanelKind }>) => {
    const seen = visibleIn(model);
    setVisible((old) => (old.size === seen.size && [...seen].every((k) => old.has(k)) ? old : seen));
  }, []);

  const state: StudioState = {
    item,
    pick,
    variant,
    setVariant,
    night,
    setNight,
    spin,
    setSpin,
    frameKey,
    reframe: () => setFrameKey((k) => k + 1),
    preview,
    ran: !!ran,
    files,
    code,
    setCode,
    runCode,
    resetCode: () => {
      setCode(item.usage);
      setRan(null);
      setError(null);
    },
    error,
    graph,
    graphVersion,
    setGraph,
    resetGraph: () => {
      setGraph(DEFAULT_GRAPH);
      setGraphVersion((v) => v + 1);
    },
    shaderOn,
    setShaderOn,
    shaderError,
    openShaderInPlayground: () => {
      const src = `${item.usage}\n\n// Your shader graph, on every mesh in the scene.\n{\n${graphToCode(graph)}\n\nscene.traverse((o) => {\n  if (o.isMesh) o.material = material;\n});\n}\n`;
      setCode(src);
      setShaderOn(false);
      runCode(src);
      workspace.current?.selectTab("play");
    },
    visible,
  };

  return (
    <Ctx.Provider value={state}>
      <div data-studio className="grid h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] overflow-hidden">
        <header className="flex h-11 items-center gap-2 border-b px-3">
          <Link href="/" aria-label="tslkit home">
            <Logo />
          </Link>
          <span className="hidden text-sm text-muted-foreground md:inline">3D components in TSL, ready to copy</span>
          <nav className="ml-auto flex items-center gap-0.5 text-sm">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                localStorage.removeItem(layoutKey);
                workspace.current?.setModel(mobile ? MOBILE : DESKTOP);
              }}
            >
              <LayoutGridIcon /> <span className="hidden sm:inline">Reset layout</span>
            </Button>
            <a href="/llms.txt" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              llms.txt
            </a>
            <a
              href="https://github.com/Md-Mosabbir/tslkit"
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden sm:inline-flex")}
            >
              GitHub
            </a>
          </nav>
        </header>
        <Workspace<{ kind: PanelKind }>
          workspaceRef={workspace}
          className="studio-workspace min-h-0"
          defaultModel={defaultModel}
          renderTabContent={renderTabContent}
          renderTab={renderTab}
          renderTabsetToolbar={renderToolbar}
          hiddenTabBehavior="keep-mounted"
          lazyTabContent
          tabsetMinWidth="160px"
          tabsetMinHeight="120px"
          onModelChanged={(m) => {
            syncVisible(m);
            try {
              localStorage.setItem(layoutKey, JSON.stringify(m));
            } catch {
              // storage is a convenience
            }
          }}
        />
      </div>
    </Ctx.Provider>
  );
}
