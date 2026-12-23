"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CopyIcon, MenuIcon, MoonIcon, PlayIcon, RotateCcwIcon, ScanIcon, SunIcon } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { PREVIEWS, type Preview } from "@/lib/previews";
import { readGraph } from "@/lib/node-graph";
import { run } from "@/lib/runtime";
import { CATEGORIES, ITEMS, getItem, type Item } from "@registry/manifest";

import Viewport from "./viewport";

const CodeEditor = dynamic(() => import("./code-editor"), { ssr: false });
const NodeGraph = dynamic(() => import("./node-graph"), { ssr: false });

interface RegistryFile {
  path: string;
  content: string;
}

function installCommand(name: string) {
  return `npx shadcn@latest add ${location.origin}/r/${name}.json`;
}

async function copy(text: string, what: string) {
  await navigator.clipboard.writeText(text);
  toast(`Copied ${what}`);
}

function ComponentList({ active, onPick }: { active: string; onPick: (name: string) => void }) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const match = (i: Item) => !query || `${i.title} ${i.name} ${i.description}`.toLowerCase().includes(query);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="p-3">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search components"
          aria-label="Search components"
        />
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <nav className="px-3 pb-6">
          {CATEGORIES.map((c) => {
            const items = ITEMS.filter((i) => i.category === c.id && match(i));
            if (!items.length) return null;
            return (
              <section key={c.id} className="mt-4 first:mt-1">
                <h2 className="px-2 pb-1 text-sm text-muted-foreground">{c.title}</h2>
                <ul>
                  {items.map((i) => (
                    <li key={i.name}>
                      <button
                        type="button"
                        onClick={() => onPick(i.name)}
                        aria-current={i.name === active ? "page" : undefined}
                        className={cn(
                          "w-full rounded-md px-2 py-1.5 text-left text-[15px] leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground",
                          i.name === active ? "bg-foreground text-background" : "hover:bg-muted",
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

export default function Studio({ initial }: { initial: string }) {
  const [name, setName] = useState(initial);
  const item = getItem(name) ?? ITEMS[0]!;
  const def = PREVIEWS[item.name];
  const [variant, setVariant] = useState(def?.variants?.[0] ?? "");
  const [night, setNight] = useState(false);
  const [spin, setSpin] = useState(true);
  const [frameKey, setFrameKey] = useState(0);
  const [tab, setTab] = useState("code");
  const [listOpen, setListOpen] = useState(false);
  const [files, setFiles] = useState<RegistryFile[]>([]);
  const [fileIdx, setFileIdx] = useState(0);
  const [code, setCode] = useState(item.usage);
  const [ran, setRan] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pick = useCallback((next: string) => {
    const d = PREVIEWS[next];
    setName(next);
    setVariant(d?.variants?.[0] ?? "");
    setRan(null);
    setError(null);
    setCode(getItem(next)?.usage ?? "");
    setFileIdx(0);
    setListOpen(false);
    history.replaceState(null, "", `/c/${next}`);
  }, []);

  // The built-in preview for the current item and variant.
  const builtIn = useMemo<Preview | null>(() => {
    try {
      return def ? def.make(variant || def.variants?.[0] || "") : null;
    } catch (e) {
      console.error(e);
      return null;
    }
  }, [def, variant]);
  const preview = ran ?? builtIn;
  const graph = useMemo(() => (tab === "nodes" ? readGraph(preview?.object ?? null) : null), [tab, preview]);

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

  const runCode = useCallback(() => {
    try {
      setRan(run(code));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [code]);

  const file = files[fileIdx];

  return (
    <div className="grid h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] overflow-hidden">
      <header className="flex h-12 items-center gap-2 border-b px-3 lg:px-4">
        <Sheet open={listOpen} onOpenChange={setListOpen}>
          <SheetTrigger
            render={<Button variant="ghost" size="icon" className="lg:hidden" aria-label="Show components" />}
          >
            <MenuIcon />
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <SheetHeader className="border-b">
              <SheetTitle>Components</SheetTitle>
            </SheetHeader>
            <ComponentList active={item.name} onPick={pick} />
          </SheetContent>
        </Sheet>
        <Link href="/" className="text-lg font-semibold tracking-tight">
          tslkit
        </Link>
        <span className="hidden text-sm text-muted-foreground sm:inline">3D components in TSL, ready to copy</span>
        <nav className="ml-auto flex items-center gap-1 text-sm">
          <a href="/llms.txt" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            llms.txt
          </a>
          <a href="/r/registry.json" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            registry.json
          </a>
        </nav>
      </header>

      <div className="grid min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,52svh)_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)_28rem] lg:grid-rows-1">
        <aside className="hidden min-h-0 border-r lg:block">
          <ComponentList active={item.name} onPick={pick} />
        </aside>

        <main className="relative min-h-0 border-b lg:border-b-0">
          <Viewport preview={preview} night={night} spin={spin} frameKey={frameKey} />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 lg:p-6">
            <h1 className="text-3xl font-semibold tracking-tight text-balance lg:text-5xl">
              {ran ? "Playground" : item.title}
            </h1>
            <p className="mt-1 hidden max-w-[60ch] text-pretty text-muted-foreground sm:block">
              {ran ? `Your code, run against tslkit. Reset to go back to ${item.title}.` : item.description}
            </p>
          </div>
          <div className="absolute top-3 right-3 left-3 flex flex-wrap items-start justify-end gap-2">
            {def?.variants && !ran ? (
              <div className="mr-auto flex flex-wrap gap-1" role="group" aria-label="Variant">
                {def.variants.map((v) => (
                  <Button
                    key={v}
                    size="sm"
                    variant={v === variant ? "default" : "outline"}
                    onClick={() => setVariant(v)}
                    className="capitalize"
                  >
                    {v}
                  </Button>
                ))}
              </div>
            ) : null}
            <label className="flex h-7 items-center gap-2 rounded-md border bg-background px-2 text-sm">
              {night ? <MoonIcon className="size-3.5" /> : <SunIcon className="size-3.5" />}
              Night
              <Switch checked={night} onCheckedChange={setNight} size="sm" />
            </label>
            <label className="flex h-7 items-center gap-2 rounded-md border bg-background px-2 text-sm">
              Turn
              <Switch checked={spin} onCheckedChange={setSpin} size="sm" />
            </label>
            <Button size="icon-sm" variant="outline" onClick={() => setFrameKey((k) => k + 1)} aria-label="Reframe">
              <ScanIcon />
            </Button>
          </div>
        </main>

        <section className="flex min-h-0 min-w-0 flex-col lg:border-l">
          <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="flex min-h-0 flex-1 flex-col gap-0">
            <TabsList variant="line" className="w-full justify-start border-b px-3">
              <TabsTrigger value="code">Code</TabsTrigger>
              <TabsTrigger value="play">Playground</TabsTrigger>
              <TabsTrigger value="nodes">Nodes</TabsTrigger>
              <TabsTrigger value="use">Use it</TabsTrigger>
            </TabsList>

            <TabsContent value="code" className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center gap-1 overflow-x-auto border-b px-3 py-1.5">
                {files.map((f, i) => (
                  <Button
                    key={f.path}
                    size="xs"
                    variant={i === fileIdx ? "secondary" : "ghost"}
                    onClick={() => setFileIdx(i)}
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
              </div>
              <div className="min-h-0 flex-1">
                {file ? <CodeEditor key={file.path} value={file.content} readOnly label={file.path} /> : null}
              </div>
            </TabsContent>

            <TabsContent value="play" className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center gap-1 border-b px-3 py-1.5">
                <Button size="xs" onClick={runCode}>
                  <PlayIcon /> Run
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => {
                    setCode(item.usage);
                    setRan(null);
                    setError(null);
                  }}
                >
                  <RotateCcwIcon /> Reset
                </Button>
                <span className="ml-auto hidden text-xs text-muted-foreground sm:inline">
                  Ctrl or ⌘ + Enter runs it
                </span>
              </div>
              <p className="border-b px-3 py-2 text-xs text-pretty text-muted-foreground">
                Import from three/webgpu, three/tsl or any @/tslkit path. Add objects to{" "}
                <code className="font-mono">scene</code>; animate them with{" "}
                <code className="font-mono">onFrame((t, dt) =&gt; …)</code>.
              </p>
              <div className="min-h-0 flex-1">
                <CodeEditor value={code} onChange={setCode} onRun={runCode} label="Playground code" />
              </div>
              {error ? (
                <pre
                  role="alert"
                  className="max-h-28 overflow-auto border-t bg-foreground px-3 py-2 font-mono text-xs whitespace-pre-wrap text-background"
                >
                  {error}
                </pre>
              ) : null}
            </TabsContent>

            <TabsContent value="nodes" className="min-h-0 flex-1">
              {graph ? <NodeGraph graph={graph} /> : null}
            </TabsContent>

            <TabsContent value="use" className="min-h-0 flex-1 overflow-y-auto">
              <div className="space-y-6 p-4 text-sm">
                <div>
                  <h2 className="mb-2 font-medium">Add it to your project</h2>
                  <div className="flex items-stretch gap-1">
                    <code className="min-w-0 flex-1 overflow-x-auto rounded-md border px-3 py-2 font-mono text-xs whitespace-nowrap">
                      npx shadcn@latest add …/r/{item.name}.json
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
                  <p className="mt-2 text-muted-foreground">
                    Files go to <code className="font-mono">src/tslkit/</code>
                    {item.requires?.length ? <>, along with {item.requires.join(" and ")}.</> : "."} You need three
                    0.187 or later.
                  </p>
                </div>
                <div>
                  <h2 className="mb-2 font-medium">Exports</h2>
                  <p className="font-mono text-xs leading-relaxed">{item.exports.join(", ")}</p>
                </div>
                <div>
                  <h2 className="mb-2 font-medium">Example</h2>
                  <pre className="overflow-x-auto rounded-md border p-3 font-mono text-xs leading-relaxed">
                    {item.usage}
                  </pre>
                </div>
                <div>
                  <h2 className="mb-2 font-medium">Credit</h2>
                  <p className="text-pretty text-muted-foreground">{item.credit}</p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </section>
      </div>
    </div>
  );
}
