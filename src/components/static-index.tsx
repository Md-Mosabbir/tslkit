import Link from "next/link";
import { CATEGORIES, ITEMS, type Item } from "@registry/manifest";
import { Logo } from "@/components/logo";
import { SITE } from "@/lib/site";

/**
 * Server-rendered HTML for the studio's routes: what search engines, link
 * previews and visitors without JavaScript read. Real browsers see it only
 * until the studio (client-only: WebGPU, canvases) mounts and hides it.
 */
export function StaticIndex({ item }: { item?: Item }) {
  const install = item ? `npx @md_mosabbir/tslkit add ${item.name}` : "npx @md_mosabbir/tslkit add windmill";
  return (
    <div data-static-index className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-10 px-6 py-8">
      <header className="flex items-center justify-between">
        <Link href="/" aria-label="tslkit home">
          <Logo />
        </Link>
        <nav className="flex gap-4 text-sm text-muted-foreground">
          <a href="/llms.txt">llms.txt</a>
          <a href={SITE.repo}>GitHub</a>
          <a href={SITE.npm}>npm</a>
        </nav>
      </header>

      <main className="flex flex-col gap-4">
        {item ? (
          <>
            <p className="text-sm text-muted-foreground">
              {CATEGORIES.find((c) => c.id === item.category)?.title} · three.js TSL component
            </p>
            <h1 className="text-4xl font-semibold tracking-tight">{item.title}</h1>
            <p className="text-lg text-muted-foreground">{item.description}</p>
            <pre className="overflow-x-auto rounded-md border bg-muted p-3 font-mono text-sm">{install}</pre>
            <h2 className="mt-4 font-medium">Usage</h2>
            <pre className="overflow-x-auto rounded-md border p-3 font-mono text-xs">{item.usage}</pre>
            <p className="text-sm text-muted-foreground">Credit: {item.credit}</p>
          </>
        ) : (
          <>
            <h1 className="text-4xl font-semibold tracking-tight">{SITE.tagline}</h1>
            <p className="text-lg text-muted-foreground">{SITE.description}</p>
            <pre className="overflow-x-auto rounded-md border bg-muted p-3 font-mono text-sm">{install}</pre>
          </>
        )}
      </main>

      <nav aria-label="Components" className="grid gap-6 sm:grid-cols-2">
        {CATEGORIES.map((c) => (
          <section key={c.id}>
            <h2 className="mb-2 text-sm font-medium">{c.title}</h2>
            <ul className="space-y-1 text-sm text-muted-foreground">
              {ITEMS.filter((i) => i.category === c.id).map((i) => (
                <li key={i.name}>
                  <Link href={`/c/${i.name}`}>{i.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
    </div>
  );
}

/** schema.org JSON-LD for the site, or for one component. */
export function JsonLd({ item }: { item?: Item }) {
  const data = item
    ? {
        "@context": "https://schema.org",
        "@type": "SoftwareSourceCode",
        name: item.title,
        description: item.description,
        url: `${SITE.url}/c/${item.name}`,
        codeRepository: SITE.repo,
        programmingLanguage: "TypeScript",
        runtimePlatform: "three.js (WebGPU, TSL)",
        license: "https://opensource.org/licenses/MIT",
        isPartOf: { "@type": "WebSite", name: SITE.name, url: SITE.url },
      }
    : {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE.name,
        url: SITE.url,
        description: SITE.description,
        author: { "@type": "Person", name: SITE.author },
      };
  return (
    <script
      type="application/ld+json"
      // JSON.stringify escapes quotes; replacing "<" keeps a "</script>" in text from closing the tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
