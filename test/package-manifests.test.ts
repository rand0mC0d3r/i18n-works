import { spawnSync } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));
const IGNORED_DIRS = new Set([".astro", ".git", ".next", ".output", ".svelte-kit", "build", "dist", "node_modules"]);
const PACKAGE_JSON_BUNFIG = path.join(REPO_ROOT, "scripts/package-json.bunfig.toml");
const PACKAGE_JSON_ESLINT_CONFIG = path.join(REPO_ROOT, "scripts/package-json.eslint.config.mjs");
const EXPECTED_WORKSPACE_PACKAGES = [
  "analog",
  "astro",
  "cli",
  "cms-wordpress",
  "compiler",
  "core",
  "next",
  "parcel",
  "providers",
  "runtime",
  "svelte",
  "unplugin",
  "vue",
];

interface RawManifest {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Partial<Record<string, { optional?: boolean }>>;
  version: string;
}

interface NormalizedManifest {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  peerDependencies: Record<string, string>;
  peerDependenciesMeta: Partial<Record<string, { optional?: boolean }>>;
  version: string;
}

async function readManifest(relativePath: string): Promise<NormalizedManifest> {
  const raw = JSON.parse(await readFile(path.join(REPO_ROOT, relativePath), "utf8")) as RawManifest;
  return {
    dependencies: raw.dependencies ?? {},
    devDependencies: raw.devDependencies ?? {},
    peerDependencies: raw.peerDependencies ?? {},
    peerDependenciesMeta: raw.peerDependenciesMeta ?? {},
    version: raw.version,
  };
}

function internalEntries(record: Record<string, string>): [string, string][] {
  return Object.entries(record).filter(([name]) => name.startsWith("@i18n-works/"));
}

function optionalFlags(manifest: NormalizedManifest, peers: string[]): boolean[] {
  return peers.map((peer) => manifest.peerDependenciesMeta[peer]?.optional === true);
}

async function listRepoPackageJsons(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) {
        results.push(...(await listRepoPackageJsons(fullPath)));
      }
    } else if (entry.name === "package.json") {
      results.push(path.relative(REPO_ROOT, fullPath).replaceAll("\\", "/"));
    }
  }
  return results.toSorted();
}

function listCommandFiles(args: string[]): string[] {
  const result = spawnSync("bun", args, { cwd: REPO_ROOT, encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`bun ${args.join(" ")} failed: ${result.stderr}`);
  }
  return result.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => (path.isAbsolute(line) ? path.relative(REPO_ROOT, line) : line).replaceAll("\\", "/"))
    .filter((line) => line === "package.json" || line.endsWith("/package.json"))
    .toSorted();
}

describe("package manifests", () => {
  it("keeps the consolidated 13 workspace packages and marks root peers optional", async () => {
    const root = await readManifest("package.json");
    const deps = Object.keys(root.dependencies);
    const peers = Object.keys(root.peerDependencies);
    const packageDirs = (await readdir(path.join(REPO_ROOT, "packages"), { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .toSorted();

    expect(packageDirs).toStrictEqual(EXPECTED_WORKSPACE_PACKAGES);
    expect(deps.filter((name) => name.startsWith("@i18n-works/bundler-"))).toStrictEqual([]);
    expect(deps.filter((name) => name.startsWith("@i18n-works/framework-"))).toStrictEqual([]);
    expect(peers).toStrictEqual(["@rspack/core", "esbuild", "rollup", "vite", "webpack"]);
    expect(optionalFlags(root, peers)).toStrictEqual([true, true, true, true, true]);
  });

  it("keeps core free of internal dependencies, cli free of bundler packages, and rolldown out of compiler peers", async () => {
    const core = await readManifest("packages/core/package.json");
    const cli = await readManifest("packages/cli/package.json");
    const compiler = await readManifest("packages/compiler/package.json");
    expect(internalEntries(core.dependencies)).toStrictEqual([]);
    expect(Object.keys(cli.dependencies).filter((name) => name.startsWith("@i18n-works/bundler-"))).toStrictEqual([]);
    expect(Object.keys(compiler.dependencies)).toContain("oxc-parser");
    expect(Object.keys(compiler.peerDependencies)).toStrictEqual([]);
  });
});

describe("package manifest dependencies", () => {
  it("keeps framework adapters out of unplugin dependencies and marks them as optional peers", async () => {
    const unplugin = await readManifest("packages/unplugin/package.json");
    const deps = Object.keys(unplugin.dependencies);
    const peers = Object.keys(unplugin.peerDependencies);
    expect(deps.filter((name) => name.startsWith("@i18n-works/framework-"))).toStrictEqual([]);
    expect(deps).not.toContain("@i18n-works/astro");
    expect(deps).not.toContain("@i18n-works/svelte");
    expect(deps).not.toContain("@i18n-works/vue");
    expect(peers).toStrictEqual(["@i18n-works/astro", "@i18n-works/svelte", "@i18n-works/vue"]);
    expect(optionalFlags(unplugin, peers)).toStrictEqual([true, true, true]);
  });

  it("pins internal @i18n-works/* dependencies to the manifest version across all workspace packages", async () => {
    const packageDirs = (await readdir(path.join(REPO_ROOT, "packages"), { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map((entry) => `packages/${entry.name}/package.json`);
    for (const manifestPath of ["package.json", ...packageDirs]) {
      const manifest = await readManifest(manifestPath);
      const pins = [
        ...internalEntries(manifest.dependencies),
        ...internalEntries(manifest.devDependencies),
        ...internalEntries(manifest.peerDependencies),
      ];
      for (const [, version] of pins) {
        expect(version).toBe(manifest.version);
      }
    }
  });
});

describe("package manifest lint and format coverage", () => {
  it("applies bun fmt and package.json lint rules to every manifest in the repository", async () => {
    const manifests = await listRepoPackageJsons(REPO_ROOT);
    const formatted = listCommandFiles(["fmt", "--list-files"]);
    const linted = listCommandFiles([
      `--config=${PACKAGE_JSON_BUNFIG}`,
      "lint",
      "--config",
      PACKAGE_JSON_ESLINT_CONFIG,
      "--list-files",
    ]);
    expect(manifests).toContain("package.json");
    expect(manifests).toContain("documentation/package.json");
    expect(manifests).toContain("packages/core/package.json");
    expect(manifests).toContain("examples/framework-react/package.json");
    expect(formatted).toStrictEqual(manifests);
    expect(linted).toStrictEqual(manifests);
  });

  it("reports JSON lint violations in package.json manifests", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "i18n-works-pkg-lint-"));
    try {
      await writeFile(path.join(tempDir, "package.json"), '{\n  "name": "a",\n  "name": "b"\n}\n', "utf8");
      const result = spawnSync(
        "bun",
        [`--config=${PACKAGE_JSON_BUNFIG}`, "lint", "--config", PACKAGE_JSON_ESLINT_CONFIG, "--cwd", tempDir],
        { cwd: REPO_ROOT, encoding: "utf8" },
      );
      expect(result.status).toBe(1);
      expect(`${result.stdout}${result.stderr}`).toContain("json/no-duplicate-keys");
    } finally {
      await rm(tempDir, { force: true, recursive: true });
    }
  });
});
