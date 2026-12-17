import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));
export const PACKAGE_JSON_BUNFIG = path.join(REPO_ROOT, "scripts/package-json.bunfig.toml");
export const PACKAGE_JSON_ESLINT_CONFIG = path.join(REPO_ROOT, "scripts/package-json.eslint.config.mjs");

const IGNORED_DIRS = new Set([".astro", ".git", ".next", ".output", ".svelte-kit", "build", "dist", "node_modules"]);

type ExportTarget = Record<string, string | undefined> | string;

interface RawManifest {
  bin?: Record<string, string> | string;
  bugs?: { url?: string };
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  exports?: Record<string, ExportTarget>;
  homepage?: string;
  license?: string;
  main?: string;
  name?: string;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Partial<Record<string, { optional?: boolean }>>;
  private?: boolean;
  publishConfig?: { access?: string };
  repository?: { directory?: string; type?: string; url?: string };
  sideEffects?: boolean | string[];
  types?: string;
  version?: string;
}

export interface NormalizedManifest {
  bin: Record<string, string> | string | undefined;
  bugs: undefined | { url?: string };
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  exports: Record<string, ExportTarget>;
  homepage: string | undefined;
  license: string | undefined;
  main: string | undefined;
  name: string;
  peerDependencies: Record<string, string>;
  peerDependenciesMeta: Partial<Record<string, { optional?: boolean }>>;
  private: boolean;
  publishConfig: undefined | { access?: string };
  repository: undefined | { directory?: string; type?: string; url?: string };
  sideEffects: boolean | string[] | undefined;
  types: string | undefined;
  version: string;
}

export async function readManifest(relativePath: string): Promise<NormalizedManifest> {
  const raw = JSON.parse(await readFile(path.join(REPO_ROOT, relativePath), "utf8")) as RawManifest;
  return {
    bin: raw.bin,
    bugs: raw.bugs,
    dependencies: raw.dependencies ?? {},
    devDependencies: raw.devDependencies ?? {},
    exports: raw.exports ?? {},
    homepage: raw.homepage,
    license: raw.license,
    main: raw.main,
    name: raw.name ?? "",
    peerDependencies: raw.peerDependencies ?? {},
    peerDependenciesMeta: raw.peerDependenciesMeta ?? {},
    private: raw.private === true,
    publishConfig: raw.publishConfig,
    repository: raw.repository,
    sideEffects: raw.sideEffects,
    types: raw.types,
    version: raw.version ?? "",
  };
}

export function internalEntries(record: Record<string, string>): [string, string][] {
  return Object.entries(record).filter(([name]) => name === "i18n-works" || name.startsWith("@i18n-works/"));
}

export function optionalFlags(manifest: NormalizedManifest, peers: string[]): boolean[] {
  return peers.map((peer) => manifest.peerDependenciesMeta[peer]?.optional === true);
}

export async function listWorkspacePackageDirs(): Promise<string[]> {
  return (await readdir(path.join(REPO_ROOT, "packages"), { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .toSorted();
}

export async function listRepoPackageJsons(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name) || path.relative(REPO_ROOT, dir) === "packages") {
        results.push(...(await listRepoPackageJsons(fullPath)));
      }
    } else if (entry.name === "package.json") {
      results.push(path.relative(REPO_ROOT, fullPath).replaceAll("\\", "/"));
    }
  }
  return results.toSorted();
}

export function listCommandFiles(args: string[]): string[] {
  const result = spawnSync("bun", args, { cwd: REPO_ROOT, encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`bun ${args.join(" ")} failed: ${result.stderr}`);
  }
  return result.stdout
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => (path.isAbsolute(line) ? path.relative(REPO_ROOT, line) : line).replaceAll("\\", "/"))
    .filter((line) => line === "package.json" || line.endsWith("/package.json"))
    .toSorted();
}

export function findBadExportTypesOrder(manifest: NormalizedManifest): string[] {
  const bad: string[] = [];
  for (const [subpath, entry] of Object.entries(manifest.exports)) {
    if (typeof entry === "string") continue;
    const keys = Object.keys(entry);
    if (keys.includes("types") && keys[0] !== "types") bad.push(subpath);
  }
  return bad;
}

/** Names of the executables a manifest declares, whether `bin` is a string or a map. */
export function binNames(manifest: NormalizedManifest): string[] {
  if (manifest.bin === undefined) return [];
  return typeof manifest.bin === "string" ? [manifest.name] : Object.keys(manifest.bin);
}

/** Subpaths with an `import` condition but no `default`, which `require(esm)` and CommonJS configs cannot resolve. */
export function findMissingDefaultCondition(manifest: NormalizedManifest): string[] {
  return Object.entries(manifest.exports)
    .filter(([, entry]) => typeof entry !== "string" && "import" in entry && !("default" in entry))
    .map(([subpath]) => subpath);
}

export function findMissingDistTargets(pkgDir: string, manifest: NormalizedManifest): string[] {
  if (!existsSync(path.join(pkgDir, "dist"))) return [];
  const targets = new Set<string>();
  if (manifest.main !== undefined) targets.add(manifest.main);
  if (manifest.types !== undefined) targets.add(manifest.types);
  if (typeof manifest.bin === "string") targets.add(manifest.bin);
  else if (manifest.bin !== undefined) {
    for (const target of Object.values(manifest.bin)) targets.add(target);
  }
  for (const entry of Object.values(manifest.exports)) {
    if (typeof entry === "string") targets.add(entry);
    else {
      for (const value of Object.values(entry)) {
        if (value !== undefined) targets.add(value);
      }
    }
  }
  return [...targets].filter((target) => !existsSync(path.join(pkgDir, target)));
}

export function findWorkspaceCycle(graph: Map<string, string[]>): string[] | undefined {
  const state = new Map<string, "done" | "visiting">();
  const stack: string[] = [];
  const visit = (node: string): string[] | undefined => {
    state.set(node, "visiting");
    stack.push(node);
    for (const next of graph.get(node) ?? []) {
      const nextState = state.get(next);
      if (nextState === "visiting") return [...stack.slice(stack.indexOf(next)), next];
      if (nextState === undefined) {
        const cycle = visit(next);
        if (cycle !== undefined) return cycle;
      }
    }
    stack.pop();
    state.set(node, "done");
    return undefined;
  };
  for (const node of graph.keys()) {
    if (state.get(node) === undefined) {
      const cycle = visit(node);
      if (cycle !== undefined) return cycle;
    }
  }
  return undefined;
}
