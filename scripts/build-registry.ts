/**
 * Builds the public registry from registry/manifest.ts:
 *   public/r/<name>.json   one shadcn registry item per component (with file contents)
 *   public/r/registry.json the index, in shadcn's registry format
 *   public/llms.txt        a plain-text map of the library for AI agents
 *
 * The item JSON is what `npx @md_mosabbir/tslkit add` reads (and it's valid shadcn too).
 * Runs before `dev` and `build`. Set TSLKIT_URL to the deployed origin.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CATEGORIES, ITEMS, type Item } from "../registry/manifest";

const BASE = (process.env.TSLKIT_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "tslkit.vercel.app").replace(
  /^(?!https?:)/,
  "https://",
);
const ROOT = join(import.meta.dirname, "..");
const OUT = join(ROOT, "public", "r");
mkdirSync(OUT, { recursive: true });

const url = (name: string) => `${BASE}/r/${name}.json`;

/** Every item this one needs, directly or through others. */
function closure(item: Item, seen = new Set<string>()): string[] {
  for (const r of item.requires ?? []) {
    if (seen.has(r)) continue;
    seen.add(r);
    const dep = ITEMS.find((i) => i.name === r);
    if (!dep) throw new Error(`${item.name} requires unknown item "${r}"`);
    closure(dep, seen);
  }
  return [...seen];
}

// Check that every relative import in a file is shipped by the item or one it requires.
function checkImports(item: Item) {
  const shipped = new Set(
    [item, ...closure(item).map((n) => ITEMS.find((i) => i.name === n)!)].flatMap((i) => i.files),
  );
  for (const f of item.files) {
    const src = readFileSync(join(ROOT, "registry", f), "utf8");
    for (const m of src.matchAll(/from ["'](\.{1,2}\/[^"']+)["']/g)) {
      const target = join(f, "..", m[1]!).replace(/\\/g, "/") + ".ts";
      if (!shipped.has(target)) throw new Error(`${item.name}: ${f} imports ${target}, which no required item ships`);
    }
  }
}

for (const item of ITEMS) {
  checkImports(item);
  const json = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: item.name,
    type: "registry:lib",
    title: item.title,
    description: item.description,
    dependencies: ["three@^0.187.0"],
    registryDependencies: (item.requires ?? []).map(url),
    files: item.files.map((f) => ({
      path: `registry/${f}`,
      type: "registry:file",
      target: `src/tslkit/${f}`,
      content: readFileSync(join(ROOT, "registry", f), "utf8"),
    })),
    categories: [item.category],
    meta: { exports: item.exports, usage: item.usage, credit: item.credit },
  };
  writeFileSync(join(OUT, `${item.name}.json`), JSON.stringify(json, null, 2));
}

writeFileSync(
  join(OUT, "registry.json"),
  JSON.stringify(
    {
      $schema: "https://ui.shadcn.com/schema/registry.json",
      name: "tslkit",
      homepage: BASE,
      items: ITEMS.map((i) => ({
        name: i.name,
        type: "registry:lib",
        title: i.title,
        description: i.description,
        categories: [i.category],
        registryDependencies: (i.requires ?? []).map(url),
        files: i.files.map((f) => ({ path: `registry/${f}`, type: "registry:file", target: `src/tslkit/${f}` })),
      })),
    },
    null,
    2,
  ),
);

const llms = [
  "# tslkit",
  "",
  "> Copy-paste 3D components for three.js, written in TSL (three's node shading language) for WebGPURenderer, with a WebGL2 fallback.",
  "",
  `Each component is TypeScript source you own. Add one with \`npx @md_mosabbir/tslkit add <name>\` (or \`npx shadcn@latest add ${BASE}/r/<name>.json\`); files land in src/tslkit/ and the components they need come with them. Every file imports from "three/webgpu" and "three/tsl" (three ^0.187).`,
  "",
  "To add a component to the library: write one .ts file that starts with a /** */ comment, imports only three/webgpu, three/tsl and tslkit files by relative path, and exports a function or class; then run `npx @md_mosabbir/tslkit push <file> --category <props|nature|fx|materials|scenes|...>`, which opens a pull request.",
  "",
  "Most props return a BufferGeometry with baked colours; draw it with kitMaterial() from lib/kit-material. Characters, items and landmarks return a Group.",
  "",
  ...CATEGORIES.flatMap((c) => {
    const items = ITEMS.filter((i) => i.category === c.id);
    return [
      `## ${c.title}`,
      "",
      ...items.flatMap((i) => [
        `### ${i.title} (${i.name})`,
        "",
        i.description,
        "",
        `- Install: npx @md_mosabbir/tslkit add ${i.name}`,
        `- Exports: ${i.exports.join(", ")}`,
        `- Files: ${i.files.map((f) => `src/tslkit/${f}`).join(", ")}`,
        ...(i.requires?.length ? [`- Requires: ${i.requires.join(", ")}`] : []),
        `- Credit: ${i.credit}`,
        "",
        "```ts",
        i.usage,
        "```",
        "",
      ]),
    ];
  }),
].join("\n");
writeFileSync(join(ROOT, "public", "llms.txt"), llms);

// The playground's module map: every registry file, importable by its installed path.
const files = [...new Set(ITEMS.flatMap((i) => i.files))].sort();
mkdirSync(join(ROOT, "src", "generated"), { recursive: true });
writeFileSync(
  join(ROOT, "src", "generated", "modules.ts"),
  [
    "// Generated by scripts/build-registry.ts. Do not edit.",
    ...files.map((f, i) => `import * as m${i} from "@registry/${f.replace(/\.ts$/, "")}";`),
    "",
    "export const REGISTRY_MODULES: Record<string, Record<string, unknown>> = {",
    ...files.map((f, i) => `  "@/tslkit/${f.replace(/\.ts$/, "")}": m${i},`),
    "};",
    "",
  ].join("\n"),
);

console.log(`tslkit: wrote ${ITEMS.length} registry items to public/r for ${BASE}`);
