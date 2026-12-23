import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { EXAMPLES } from "@/lib/shader-examples";
import { NODE_DEFS } from "@/lib/shader-graph";
import { SITE } from "@/lib/site";
import EditorLoader from "./loader";

const description =
  "A node-based shader editor for three.js TSL in the browser. Wire nodes, watch the material update live on a model, then copy the TSL or export a ready-to-use tslkit component.";

export const metadata: Metadata = {
  title: "Shader editor",
  description,
  alternates: { canonical: "/editor" },
  openGraph: { url: "/editor", title: "TSL shader editor · tslkit", description },
  twitter: { card: "summary_large_image", title: "TSL shader editor · tslkit", description },
};

const categories = [...new Set(NODE_DEFS.map((d) => d.category))].filter((c) => c !== "Output");

export default function EditorPage() {
  return (
    <>
      <EditorLoader />
      {/* For crawlers and the moment before the editor mounts; hidden by globals.css once it does. */}
      <div data-static-index className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-8 px-6 py-8">
        <header>
          <Link href="/" aria-label="tslkit home">
            <Logo />
          </Link>
        </header>
        <main className="flex flex-col gap-4">
          <h1 className="text-4xl font-semibold tracking-tight">TSL shader editor</h1>
          <p className="text-lg text-muted-foreground">{description}</p>
          <h2 className="mt-4 font-medium">Nodes</h2>
          <ul className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
            {categories.map((c) => (
              <li key={c}>
                <span className="text-foreground">{c}:</span>{" "}
                {NODE_DEFS.filter((d) => d.category === c)
                  .map((d) => d.title)
                  .join(", ")}
              </li>
            ))}
          </ul>
          <h2 className="mt-4 font-medium">Examples</h2>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {EXAMPLES.map((e) => (
              <li key={e.id}>
                <span className="text-foreground">{e.title}:</span> {e.description}
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">
            Graphs are plain JSON, so you can save them, share them as links, or have an AI agent write one. Exported
            materials can be pushed to <a href={SITE.repo}>tslkit</a> with{" "}
            <code className="font-mono">npx @md_mosabbir/tslkit push</code>.
          </p>
        </main>
      </div>
    </>
  );
}
