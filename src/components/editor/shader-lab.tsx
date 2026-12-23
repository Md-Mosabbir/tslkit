"use client";

/**
 * The standalone shader editor (/editor): the node graph, a live preview on a
 * primitive or any tslkit component, the generated TSL, and ways to keep the
 * result: browser storage, share links, JSON files and tslkit component files.
 */
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BoxGeometry,
  CylinderGeometry,
  Mesh,
  MeshStandardNodeMaterial,
  SphereGeometry,
  TorusKnotGeometry,
  type BufferGeometry,
} from "three/webgpu";
import {
  CopyIcon,
  DownloadIcon,
  FilePlusIcon,
  Link2Icon,
  MoonIcon,
  PackageIcon,
  RotateCwIcon,
  SunIcon,
  UploadIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Logo } from "@/components/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { decodeGraph, encodeGraph, parseGraph } from "@/lib/graph-share";
import { PREVIEWS, type Preview } from "@/lib/previews";
import { useShaderOnModel } from "@/lib/shader-apply";
import { EXAMPLES } from "@/lib/shader-examples";
import {
  DEFAULT_GRAPH,
  componentFn,
  componentUsage,
  graphToCode,
  graphToComponent,
  type ShaderGraph,
} from "@/lib/shader-graph";
import { cn } from "@/lib/utils";
import { ITEMS } from "@registry/manifest";

const ShaderEditor = dynamic(() => import("@/components/studio/shader-editor"), { ssr: false });
const Viewport = dynamic(() => import("@/components/studio/viewport"), { ssr: false });
const CodeEditor = dynamic(() => import("@/components/studio/code-editor"), { ssr: false });

/** Shared with the studio's shader panel, so a graph follows you between them. */
const GRAPH_KEY = "tslkit:shader-graph";
const MODEL_KEY = "tslkit:editor-model";

const BLANK: ShaderGraph = { nodes: [{ id: "out", type: "output", position: { x: 0, y: 0 } }], edges: [] };

// ---------------------------------------------------------------- preview models

const PRIMITIVES: Record<string, { title: string; geometry: () => BufferGeometry }> = {
  "torus-knot": { title: "Torus knot", geometry: () => new TorusKnotGeometry(0.6, 0.22, 256, 48) },
  sphere: { title: "Sphere", geometry: () => new SphereGeometry(0.8, 160, 80) },
  box: { title: "Box", geometry: () => new BoxGeometry(1.2, 1.2, 1.2, 48, 48, 48) },
  cylinder: { title: "Cylinder", geometry: () => new CylinderGeometry(0.6, 0.6, 1.4, 96, 48) },
};

/** Components with a preview, minus the helper library. */
const COMPONENTS = ITEMS.filter((i) => PREVIEWS[i.name] && i.category !== "lib" && i.category !== "materials");

function makeModel(id: string): Preview {
  const p = PRIMITIVES[id];
  if (p) {
    const mesh = new Mesh(p.geometry(), new MeshStandardNodeMaterial({ color: 0xd9d9d9, roughness: 0.8 }));
    return { object: mesh };
  }
  const def = PREVIEWS[id];
  if (def) return def.make(def.variants?.[0] ?? "");
  return makeModel("torus-knot");
}

// ---------------------------------------------------------------- helpers

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(`Copied ${what}`);
  } catch {
    toast("Couldn't reach the clipboard");
  }
}

function download(name: string, text: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const kebab = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// ---------------------------------------------------------------- export sheet

function ExportSheet({
  open,
  onOpenChange,
  graph,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  graph: ShaderGraph;
}) {
  const [title, setTitle] = useState("My material");
  const [description, setDescription] = useState("");
  const name = kebab(title) || "my-material";
  const info = {
    name,
    title: title.trim() || "My material",
    description: description.trim() || "A material made in the tslkit shader editor.",
  };
  const file = useMemo(() => {
    try {
      return graphToComponent(graph, info);
    } catch (e) {
      return `// ${e instanceof Error ? e.message : String(e)}`;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graph, name, info.title, info.description]);
  const push = `npx @md_mosabbir/tslkit push ./${name}.ts --category materials --title ${JSON.stringify(info.title)} --description ${JSON.stringify(info.description)}`;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Export as a tslkit component</SheetTitle>
          <SheetDescription>
            One TypeScript file with a function that returns this material. Use it in your project, or push it to tslkit
            for others.
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-3 px-4">
          <label className="grid gap-1 text-sm">
            <span className="text-muted-foreground">Name</span>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="text-muted-foreground">What it looks like</span>
            <Input
              value={description}
              placeholder="Glossy blue tiles with thin white grout."
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <p className="text-xs text-muted-foreground">
            Saves as <code className="font-mono">{name}.ts</code>, exporting{" "}
            <code className="font-mono">{componentFn(name)}()</code>.
          </p>
          <pre className="min-h-0 flex-1 overflow-auto rounded-md border bg-muted p-3 font-mono text-[11px] leading-relaxed">
            {file}
          </pre>
          <div className="grid gap-1 text-xs">
            <span className="text-muted-foreground">Then, to add it to the library (opens a pull request):</span>
            <button
              type="button"
              onClick={() => copy(push, "the push command")}
              className="truncate rounded-md border px-2 py-1.5 text-left font-mono hover:bg-muted"
              title="Copy"
            >
              {push}
            </button>
          </div>
        </div>
        <SheetFooter className="flex-row justify-end">
          <Button variant="outline" onClick={() => copy(componentUsage(info), "the usage snippet")}>
            Copy usage
          </Button>
          <Button variant="outline" onClick={() => copy(file, "the component")}>
            <CopyIcon /> Copy
          </Button>
          <Button onClick={() => download(`${name}.ts`, file, "text/typescript")}>
            <DownloadIcon /> Download {name}.ts
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

// ---------------------------------------------------------------- page

const selectClass = cn(
  buttonVariants({ variant: "outline", size: "sm" }),
  "max-w-40 cursor-pointer appearance-none bg-background pr-2 text-left",
);

export default function ShaderLab() {
  const [graph, setGraphState] = useState<ShaderGraph>(DEFAULT_GRAPH);
  const [version, setVersion] = useState(0);
  // Client-only component (no SSR), so storage can be read on first render.
  const [model, setModel] = useState(() => {
    const m = localStorage.getItem(MODEL_KEY);
    return m && (PRIMITIVES[m] || PREVIEWS[m]) ? m : "torus-knot";
  });
  const [night, setNight] = useState(false);
  const [spin, setSpin] = useState(true);
  const [codeTab, setCodeTab] = useState<"tsl" | "json">("tsl");
  const [exporting, setExporting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  /** Replace the whole graph (load, example, import); the editor redraws. */
  const replace = useCallback((g: ShaderGraph) => {
    setGraphState(g);
    setVersion((v) => v + 1);
  }, []);

  // First load: a shared link wins, then what was left in this browser.
  useEffect(() => {
    const hash = new URLSearchParams(location.hash.slice(1)).get("g");
    const stored = () => {
      try {
        const g = localStorage.getItem(GRAPH_KEY);
        replace(g ? parseGraph(g) : DEFAULT_GRAPH);
      } catch {
        replace(DEFAULT_GRAPH);
      }
    };
    if (hash) {
      decodeGraph(hash)
        .then((g) => {
          replace(g);
          toast("Opened the shared graph");
          history.replaceState(null, "", location.pathname);
        })
        .catch(() => {
          toast("That link's graph couldn't be read");
          stored();
        });
    } else stored();
  }, [replace]);

  const setGraph = useCallback((g: ShaderGraph) => {
    setGraphState(g);
    try {
      localStorage.setItem(GRAPH_KEY, JSON.stringify(g));
    } catch {
      // storage is a convenience
    }
  }, []);

  const preview = useMemo(() => makeModel(model), [model]);
  const [frameKey, setFrameKey] = useState(0);
  const error = useShaderOnModel(preview.object, graph, true);

  const code = useMemo(() => {
    if (codeTab === "json") return JSON.stringify(graph, null, 2);
    try {
      return graphToCode(graph);
    } catch (e) {
      return `// ${e instanceof Error ? e.message : String(e)}`;
    }
  }, [graph, codeTab]);

  // The JSON tab's edits, applied on request so typing isn't reformatted under the cursor.
  const draft = useRef<string | null>(null);
  const applyDraft = useCallback(() => {
    if (draft.current === null) return;
    try {
      replace(parseGraph(draft.current));
      draft.current = null;
      toast("Applied the JSON");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't read that JSON");
    }
  }, [replace]);

  const share = async () => {
    const url = `${location.origin}/editor#g=${await encodeGraph(graph)}`;
    await copy(url, "a link to this graph");
  };

  const importFile = async (file: File) => {
    try {
      replace(parseGraph(await file.text()));
      toast(`Opened ${file.name}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't read that file");
    }
  };

  return (
    <div data-shader-lab className="grid h-dvh grid-rows-[auto_minmax(0,1fr)] overflow-hidden">
      <header className="flex h-11 items-center gap-2 border-b px-3">
        <Link href="/" aria-label="tslkit home">
          <Logo />
        </Link>
        <span className="text-sm text-muted-foreground">/</span>
        <h1 className="text-sm font-medium">Shader editor</h1>
        <div className="ml-3 hidden items-center gap-1 md:flex">
          <select
            aria-label="Open an example"
            className={selectClass}
            value=""
            onChange={(e) => {
              const ex = EXAMPLES.find((x) => x.id === e.target.value);
              if (ex) {
                replace(ex.graph);
                toast(ex.title, { description: ex.description });
              }
            }}
          >
            <option value="" disabled>
              Examples
            </option>
            {EXAMPLES.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.title}
              </option>
            ))}
          </select>
          <Button size="sm" variant="ghost" onClick={() => replace(BLANK)}>
            <FilePlusIcon /> New
          </Button>
          <Button size="sm" variant="ghost" onClick={() => fileInput.current?.click()}>
            <UploadIcon /> Open
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importFile(f);
              e.target.value = "";
            }}
          />
          <Button
            size="sm"
            variant="ghost"
            onClick={() => download("shader-graph.json", JSON.stringify(graph, null, 2), "application/json")}
          >
            <DownloadIcon /> Save
          </Button>
          <Button size="sm" variant="ghost" onClick={share}>
            <Link2Icon /> Share
          </Button>
        </div>
        <nav className="ml-auto flex items-center gap-1 text-sm">
          <Button size="sm" onClick={() => setExporting(true)}>
            <PackageIcon /> Export component
          </Button>
          <Link href="/" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden sm:inline-flex")}>
            Studio
          </Link>
        </nav>
      </header>

      <ResizablePanelGroup orientation="horizontal">
        <ResizablePanel defaultSize="62" minSize={320}>
          <ShaderEditor graph={graph} onChange={setGraph} version={version} />
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel defaultSize="38" minSize={280}>
          <ResizablePanelGroup orientation="vertical">
            <ResizablePanel defaultSize="55" minSize={160}>
              <div className="relative size-full">
                <Viewport preview={preview} night={night} spin={spin} frameKey={frameKey} />
                <div className="absolute inset-x-0 top-0 flex flex-wrap items-center gap-1 p-2">
                  <select
                    aria-label="Preview model"
                    className={selectClass}
                    value={model}
                    onChange={(e) => {
                      setModel(e.target.value);
                      localStorage.setItem(MODEL_KEY, e.target.value);
                    }}
                  >
                    <optgroup label="Shapes">
                      {Object.entries(PRIMITIVES).map(([id, p]) => (
                        <option key={id} value={id}>
                          {p.title}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="tslkit components">
                      {COMPONENTS.map((i) => (
                        <option key={i.name} value={i.name}>
                          {i.title}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  <Button
                    size="icon-sm"
                    variant="outline"
                    className="bg-background"
                    aria-label={night ? "Day" : "Night"}
                    onClick={() => setNight((n) => !n)}
                  >
                    {night ? <SunIcon /> : <MoonIcon />}
                  </Button>
                  <Button
                    size="icon-sm"
                    variant={spin ? "default" : "outline"}
                    className={spin ? "" : "bg-background"}
                    aria-label="Turntable"
                    aria-pressed={spin}
                    onClick={() => setSpin((s) => !s)}
                  >
                    <RotateCwIcon />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="bg-background"
                    onClick={() => setFrameKey((k) => k + 1)}
                  >
                    Frame
                  </Button>
                </div>
                {error ? (
                  <p role="alert" className="absolute inset-x-2 bottom-2 rounded-md border bg-background p-2 text-xs">
                    {error}
                  </p>
                ) : null}
              </div>
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel defaultSize="45" minSize={120}>
              <div className="grid size-full grid-rows-[auto_minmax(0,1fr)]">
                <div className="flex items-center gap-2 border-b px-2 py-1">
                  <Tabs value={codeTab} onValueChange={(v) => setCodeTab(v as "tsl" | "json")}>
                    <TabsList>
                      <TabsTrigger value="tsl">TSL</TabsTrigger>
                      <TabsTrigger value="json">Graph JSON</TabsTrigger>
                    </TabsList>
                  </Tabs>
                  {codeTab === "json" ? (
                    <Button size="xs" variant="outline" className="ml-auto" onClick={applyDraft}>
                      Apply <kbd className="font-mono text-[10px] text-muted-foreground">Ctrl+Enter</kbd>
                    </Button>
                  ) : null}
                  <Button
                    size="xs"
                    variant="ghost"
                    className={codeTab === "json" ? "" : "ml-auto"}
                    onClick={() => copy(code, codeTab === "json" ? "the graph" : "the TSL")}
                  >
                    <CopyIcon /> Copy
                  </Button>
                </div>
                <CodeEditor
                  value={code}
                  readOnly={codeTab === "tsl"}
                  label={codeTab === "json" ? "Graph JSON: edit, then Ctrl+Enter to apply" : "Generated TSL"}
                  onChange={codeTab === "json" ? (text) => void (draft.current = text) : undefined}
                  onRun={codeTab === "json" ? applyDraft : undefined}
                />
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>

      <ExportSheet open={exporting} onOpenChange={setExporting} graph={graph} />
    </div>
  );
}
