#!/usr/bin/env node
/**
 * tslkit: adds components from the tslkit registry to a project, and pushes
 * new components to the library. No dependencies; Node 18+.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";

const REGISTRY = (process.env.TSLKIT_REGISTRY ?? "https://tslkit.vercel.app").replace(/\/$/, "");
const REPO = "Md-Mosabbir/tslkit";
const CATEGORIES = [
  "props",
  "nature",
  "fx",
  "characters",
  "items",
  "landmarks",
  "vehicles",
  "materials",
  "scenes",
  "lib",
];

const bold = (s) => (process.stdout.isTTY ? `\x1b[1m${s}\x1b[22m` : s);
const dim = (s) => (process.stdout.isTTY ? `\x1b[2m${s}\x1b[22m` : s);
const fail = (msg) => {
  console.error(`tslkit: ${msg}`);
  process.exit(1);
};

function parse(argv) {
  const args = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--no-")) flags[a.slice(5)] = false;
    else if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=");
      if (v !== undefined) flags[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith("--")) flags[k] = argv[++i];
      else flags[k] = true;
    } else args.push(a);
  }
  return { args, flags };
}

async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status} ${r.statusText}`);
  return r.json();
}

// ---------------------------------------------------------------- add

function projectRoot(from = process.cwd()) {
  let d = resolve(from);
  while (!existsSync(join(d, "package.json"))) {
    const up = dirname(d);
    if (up === d) return resolve(from);
    d = up;
  }
  return d;
}

function packageManager(root) {
  if (existsSync(join(root, "pnpm-lock.yaml"))) return ["pnpm", ["add"]];
  if (existsSync(join(root, "yarn.lock"))) return ["yarn", ["add"]];
  if (existsSync(join(root, "bun.lockb")) || existsSync(join(root, "bun.lock"))) return ["bun", ["add"]];
  return ["npm", ["install"]];
}

async function add(names, flags) {
  if (!names.length)
    fail(
      "say what to add, e.g. `npx @md_mosabbir/tslkit add windmill`. `npx @md_mosabbir/tslkit list` shows everything.",
    );
  const root = projectRoot();
  const base = flags.dir ? resolve(flags.dir) : join(root, existsSync(join(root, "src")) ? "src/tslkit" : "tslkit");
  const seen = new Map();
  const visit = async (url) => {
    if (seen.has(url)) return;
    seen.set(url, null);
    const item = await getJson(url);
    seen.set(url, item);
    // Dependencies are read from the same registry as the item that names them.
    for (const dep of item.registryDependencies ?? []) await visit(new URL(`./${dep.split("/").pop()}`, url).href);
  };
  for (const n of names)
    await visit(n.startsWith("http") ? n : `${REGISTRY}/r/${n}.json`).catch((e) =>
      fail(`couldn't fetch "${n}" (${e.message})`),
    );

  let wrote = 0;
  let kept = 0;
  for (const item of seen.values()) {
    for (const f of item.files) {
      const out = join(base, f.target.replace(/^src\/tslkit\//, ""));
      if (existsSync(out) && !flags.overwrite) {
        kept++;
        continue;
      }
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, f.content);
      wrote++;
      console.log(`  ${dim("+")} ${relative(process.cwd(), out)}`);
    }
  }
  console.log(
    `${bold(`Added ${[...seen.values()].map((i) => i.name).join(", ")}`)}: ${wrote} file${wrote === 1 ? "" : "s"} written${kept ? `, ${kept} kept (use --overwrite to replace)` : ""}.`,
  );

  const pkgPath = join(root, "package.json");
  const pkg = existsSync(pkgPath) ? JSON.parse(readFileSync(pkgPath, "utf8")) : null;
  const hasThree = pkg && (pkg.dependencies?.three || pkg.devDependencies?.three);
  if (pkg && !hasThree && flags.install !== false) {
    const [pm, cmd] = packageManager(root);
    console.log(`Installing three with ${pm}…`);
    const r = spawnSync(pm, [...cmd, "three@^0.187.0"], {
      cwd: root,
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    if (r.status !== 0) console.log(`Install three yourself: ${pm} ${cmd.join(" ")} three@^0.187.0`);
  }
  const first = [...seen.values()][0];
  if (first?.meta?.usage) console.log(`\n${dim("Use it (imports assume @/ points at src/):")}\n${first.meta.usage}\n`);
}

async function list() {
  const reg = await getJson(`${REGISTRY}/r/registry.json`).catch((e) => fail(e.message));
  const by = new Map();
  for (const i of reg.items) {
    const c = i.categories?.[0] ?? "other";
    if (!by.has(c)) by.set(c, []);
    by.get(c).push(i);
  }
  for (const [c, items] of by) {
    console.log(bold(c));
    for (const i of items) console.log(`  ${i.name.padEnd(18)} ${dim(i.title)}`);
  }
}

// ---------------------------------------------------------------- push

/** Checks a component file against the library's rules. Returns what it found. */
function inspect(src, file) {
  const problems = [];
  if (!/^\s*\/\*\*[\s\S]*?\*\//.test(src))
    problems.push("start the file with a /** ... */ comment saying what it is and where it came from");
  const imports = [...src.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
  const relativeImports = [];
  for (const i of imports) {
    if (i === "three/webgpu" || i === "three/tsl") continue;
    if (i.startsWith(".")) relativeImports.push(i);
    else problems.push(`it imports "${i}"; use only three/webgpu, three/tsl and tslkit files (relative paths)`);
  }
  if (/from\s+["']three["']/.test(src)) problems.push('import from "three/webgpu", not "three"');
  const exports = [...src.matchAll(/export\s+(?:async\s+)?(?:function|class|const|let)\s+([A-Za-z_$][\w$]*)/g)].map(
    (m) => m[1],
  );
  if (!exports.length) problems.push("export at least one function or class");
  if (problems.length) fail(`${file} isn't ready yet:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  return { exports, relativeImports };
}

function guessUsage(name, category, exports) {
  const fn = exports.find((e) => /^make[A-Z]/.test(e)) ?? exports.find((e) => /Geometry$/.test(e)) ?? exports[0];
  const path = `@/tslkit/${category}/${name}`;
  const material = exports.find((e) => /Material$/.test(e));
  if (material)
    return `import { Mesh, TorusKnotGeometry } from "three/webgpu";\nimport { ${material} } from "${path}";\n\nscene.add(new Mesh(new TorusKnotGeometry(0.6, 0.22, 200, 32), ${material}()));`;
  if (/Geometry$/.test(fn))
    return `import { Mesh } from "three/webgpu";\nimport { ${fn} } from "${path}";\nimport { kitMaterial } from "@/tslkit/lib/kit-material";\n\nscene.add(new Mesh(${fn}(), kitMaterial()));`;
  if (/^[A-Z]/.test(fn))
    return `import { ${fn} } from "${path}";\n\nconst thing = new ${fn}();\nscene.add(thing.group ?? thing.mesh ?? thing.root ?? thing);\nonFrame((t, dt) => thing.update?.(dt));`;
  return `import { ${fn} } from "${path}";\n\nconst thing = ${fn}();\nscene.add(thing.isObject3D ? thing : thing.group ?? thing.mesh ?? thing.root);\nonFrame((t, dt) => thing.update?.(dt));`;
}

const q = (s) => JSON.stringify(s);

/** Writes the file and its manifest entry into a tslkit checkout. Returns the paths it touched. */
function addToCheckout(repo, src, o) {
  const target = join(repo, "registry", o.category, `${o.name}.ts`);
  if (existsSync(target) && !o.overwrite)
    fail(`registry/${o.category}/${o.name}.ts already exists; pick another --name or pass --overwrite`);
  const manifestPath = join(repo, "registry", "manifest.ts");
  let manifest = readFileSync(manifestPath, "utf8");
  if (new RegExp(`name:\\s*"${o.name}"`).test(manifest) && !o.overwrite)
    fail(`the library already has a component called "${o.name}"`);

  // Which items ship the files it imports.
  const fileOwners = new Map();
  for (const m of manifest.matchAll(/name:\s*"([^"]+)"[\s\S]*?files:\s*\[([^\]]*)\]/g))
    for (const f of m[2].matchAll(/"([^"]+)"/g)) fileOwners.set(f[1], m[1]);
  for (const m of manifest.matchAll(/prop\(\s*"([^"]+)"/g)) fileOwners.set(`props/${m[1]}.ts`, m[1]);
  const requires = new Set();
  for (const i of o.relativeImports) {
    const f = join(o.category, i).replace(/\\/g, "/") + ".ts";
    const owner = fileOwners.get(f);
    if (!owner) fail(`it imports ${i}, which is not a tslkit file (looked for registry/${f})`);
    requires.add(owner);
  }
  // The usage snippet's tslkit imports count too (a geometry is shown with kitMaterial).
  for (const m of o.usage.matchAll(/@\/tslkit\/([\w/-]+)/g)) {
    const owner = fileOwners.get(`${m[1]}.ts`);
    if (owner && owner !== o.name) requires.add(owner);
  }

  const entry = `  {
    name: ${q(o.name)},
    title: ${q(o.title)},
    category: ${q(o.category)},
    description: ${q(o.description)},
    files: [${q(`${o.category}/${o.name}.ts`)}],
    exports: [${o.exports.map(q).join(", ")}],${requires.size ? `\n    requires: [${[...requires].map(q).join(", ")}],` : ""}
    usage: \`${o.usage.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${")}\`,
    credit: ${q(o.credit)},
  },
`;
  const at = manifest.search(/\n\];\s*\n\s*export function getItem/);
  if (at < 0) fail("couldn't find the end of ITEMS in registry/manifest.ts");
  manifest = manifest.slice(0, at + 1) + entry + manifest.slice(at + 1);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, src);
  writeFileSync(manifestPath, manifest);
  return [relative(repo, target), "registry/manifest.ts"];
}

function sh(cmd, args, cwd) {
  return execFileSync(cmd, args, { cwd, stdio: ["ignore", "pipe", "inherit"], encoding: "utf8" }).trim();
}

async function push(files, flags) {
  const file = files[0];
  if (!file) fail("say which file to push, e.g. `npx @md_mosabbir/tslkit push ./src/tower.ts`");
  if (!existsSync(file)) fail(`${file} doesn't exist`);
  const src = readFileSync(file, "utf8");
  const { exports, relativeImports } = inspect(src, file);
  const name = (flags.name ?? basename(file).replace(/\.(t|j)sx?$/, "")).replace(/[^a-z0-9-]/gi, "-").toLowerCase();
  const category = flags.category ?? "props";
  if (!CATEGORIES.includes(category)) fail(`--category must be one of ${CATEGORIES.join(", ")}`);
  const doc = src
    .match(/^\s*\/\*\*([\s\S]*?)\*\//)[1]
    .replace(/^\s*\* ?/gm, "")
    .trim();
  const o = {
    name,
    category,
    exports,
    relativeImports,
    title: flags.title ?? name.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase()),
    description: flags.description ?? doc.split(/\n\s*\n/)[0].replace(/\s+/g, " "),
    credit: flags.credit ?? "tslkit (MIT).",
    usage: flags.usage ? readFileSync(flags.usage, "utf8").trim() : guessUsage(name, category, exports),
    overwrite: !!flags.overwrite,
  };

  // Inside a tslkit checkout: write the files and stop.
  const here = projectRoot();
  if (existsSync(join(here, "registry", "manifest.ts"))) {
    const touched = addToCheckout(here, src, o);
    console.log(`${bold(`Added ${name}`)} to this checkout:\n${touched.map((t) => `  ${dim("~")} ${t}`).join("\n")}`);
    console.log(
      "Add a preview in src/lib/previews.ts if you like (the playground snippet is used otherwise), then run npm run typecheck && npm run build.",
    );
    return;
  }

  // Anywhere else: fork or clone with gh, branch, commit, open a pull request.
  if (spawnSync("gh", ["--version"]).status !== 0)
    fail("push needs the GitHub CLI (https://cli.github.com), logged in with `gh auth login`");
  const work = mkdtempSync(join(tmpdir(), "tslkit-push-"));
  console.log(dim(`Getting ${REPO}…`));
  const me = sh("gh", ["api", "user", "--jq", ".login"]);
  const canPush = sh("gh", ["api", `repos/${REPO}`, "--jq", ".permissions.push"]) === "true";
  if (canPush) sh("gh", ["repo", "clone", REPO, work, "--", "--depth=1"]);
  else {
    sh("gh", ["repo", "fork", REPO, "--clone=false"]);
    sh("gh", ["repo", "clone", `${me}/tslkit`, work, "--", "--depth=1"]);
  }
  const branch = `add-${name}`;
  sh("git", ["checkout", "-b", branch], work);
  const touched = addToCheckout(work, src, o);
  sh("git", ["add", ...touched], work);
  sh("git", ["commit", "-m", `Add ${o.title} (${category}/${name})`], work);
  sh("git", ["push", "-u", "origin", branch], work);
  const url = sh(
    "gh",
    [
      "pr",
      "create",
      "--repo",
      REPO,
      "--head",
      canPush ? branch : `${me}:${branch}`,
      "--title",
      `Add ${o.title}`,
      "--body",
      `${o.description}\n\nAdds \`registry/${category}/${name}.ts\` and its manifest entry. Pushed with \`npx @md_mosabbir/tslkit push\`.`,
    ],
    work,
  );
  console.log(`${bold("Pull request opened:")} ${url}`);
}

// ---------------------------------------------------------------- main

const HELP = `tslkit: three.js TSL components you copy into your project

  npx @md_mosabbir/tslkit add <name...>   add components (and the helpers they need)
      --dir <path>                        where files go (default src/tslkit or tslkit)
      --overwrite                         replace files that already exist
      --no-install                        don't install three
  npx @md_mosabbir/tslkit list            list every component
  npx @md_mosabbir/tslkit push <file>     put your own component into the library
      --name --category --title --description --credit --usage <file>

Installed globally (npm i -g @md_mosabbir/tslkit), the command is just \`tslkit\`.

Browse them at ${REGISTRY}`;

const [cmd, ...rest] = process.argv.slice(2);
const { args, flags } = parse(rest);
try {
  if (cmd === "add") await add(args, flags);
  else if (cmd === "list" || cmd === "ls") await list();
  else if (cmd === "push") await push(args, flags);
  else console.log(HELP);
} catch (e) {
  fail(e.message);
}
