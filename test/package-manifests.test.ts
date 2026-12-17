import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import {
  binNames,
  findBadExportTypesOrder,
  findMissingDefaultCondition,
  findMissingDistTargets,
  findWorkspaceCycle,
  internalEntries,
  listCommandFiles,
  listRepoPackageJsons,
  listWorkspacePackageDirs,
  optionalFlags,
  PACKAGE_JSON_BUNFIG,
  PACKAGE_JSON_ESLINT_CONFIG,
  readManifest,
  REPO_ROOT,
} from "./package-manifests.helpers.js";

const HOISTED_BUILD_DEV_DEPS = ["rollup-plugin-visualizer", "tsdown"];
const EXPECTED_WORKSPACE_PACKAGES = [
  "analog",
  "astro",
  "build",
  "cli",
  "cms-wordpress",
  "compiler",
  "core",
  "i18n-works",
  "next",
  "parcel",
  "providers",
  "runtime",
  "svelte",
  "unplugin",
  "vue",
];

describe("package manifests", () => {
  it("keeps the workspace root private and isolates the published umbrella in packages/i18n-works", async () => {
    const root = await readManifest("package.json");
    const umbrella = await readManifest("packages/i18n-works/package.json");
    const deps = Object.keys(umbrella.dependencies);
    const peers = Object.keys(umbrella.peerDependencies);

    expect(root.private).toBeTruthy();
    expect(root.version).toBe("");
    expect(root.exports).toStrictEqual({});
    expect(root.main).toBeUndefined();
    expect(root.bin).toBeUndefined();
    expect(root.dependencies).toStrictEqual({});
    await expect(listWorkspacePackageDirs()).resolves.toStrictEqual(EXPECTED_WORKSPACE_PACKAGES);
    expect(umbrella.name).toBe("i18n-works");
    expect(deps.filter((name) => name.startsWith("@i18n-works/bundler-"))).toStrictEqual([]);
    expect(deps.filter((name) => name.startsWith("@i18n-works/framework-"))).toStrictEqual([]);
    expect(peers).toStrictEqual(["@rspack/core", "@types/bun", "esbuild", "rollup", "vite", "webpack"]);
    expect(optionalFlags(umbrella, peers)).toStrictEqual([true, true, true, true, true, true]);
  });

  it("keeps core free of internal dependencies, cli/parcel/analog free of unplugin, and rolldown out of compiler peers", async () => {
    const core = await readManifest("packages/core/package.json");
    const cli = await readManifest("packages/cli/package.json");
    const analog = await readManifest("packages/analog/package.json");
    const parcel = await readManifest("packages/parcel/package.json");
    const compiler = await readManifest("packages/compiler/package.json");
    expect(internalEntries(core.dependencies)).toStrictEqual([]);
    expect(internalEntries(core.devDependencies)).toStrictEqual([]);
    expect(Object.keys(cli.dependencies).filter((name) => name.startsWith("@i18n-works/bundler-"))).toStrictEqual([]);
    for (const manifest of [cli, analog, parcel]) {
      expect(manifest.dependencies).not.toHaveProperty("@i18n-works/unplugin");
      expect(manifest.dependencies).not.toHaveProperty("unplugin");
    }
    expect(Object.keys(compiler.dependencies)).toContain("oxc-parser");
    expect(Object.keys(compiler.peerDependencies)).toStrictEqual([]);
  });
});

describe("package manifest dependencies and cycles", () => {
  it("keeps framework adapters out of build dependencies and marks them as optional peers", async () => {
    const buildPkg = await readManifest("packages/build/package.json");
    const unplugin = await readManifest("packages/unplugin/package.json");
    const deps = Object.keys(buildPkg.dependencies);
    const peers = Object.keys(buildPkg.peerDependencies);
    expect(deps.filter((name) => name.startsWith("@i18n-works/framework-"))).toStrictEqual([]);
    expect(deps).not.toContain("@i18n-works/astro");
    expect(deps).not.toContain("@i18n-works/svelte");
    expect(deps).not.toContain("@i18n-works/vue");
    expect(peers).toStrictEqual(["@i18n-works/astro", "@i18n-works/svelte", "@i18n-works/vue"]);
    expect(optionalFlags(buildPkg, peers)).toStrictEqual([true, true, true]);
    expect(unplugin.dependencies).toHaveProperty("@i18n-works/build");
    expect(Object.keys(unplugin.peerDependencies)).toStrictEqual([]);
  });

  it("shares one version, pins internal dependencies with caret ranges, and has zero workspace dependency cycles", async () => {
    const dirs = await listWorkspacePackageDirs();
    const manifests = await Promise.all(dirs.map((dir) => readManifest(`packages/${dir}/package.json`)));
    const root = await readManifest("package.json");
    const expectedVersion = manifests[0].version;
    const known = new Set(manifests.map((manifest) => manifest.name));
    const graph = new Map<string, string[]>();

    for (const [, version] of internalEntries(root.devDependencies)) {
      expect(version).toBe(expectedVersion);
    }
    for (const manifest of manifests) {
      expect(manifest.version).toBe(expectedVersion);
      for (const [, version] of internalEntries(manifest.devDependencies)) {
        expect(version).toBe(expectedVersion);
      }
      for (const [, version] of [
        ...internalEntries(manifest.dependencies),
        ...internalEntries(manifest.peerDependencies),
      ]) {
        expect(version).toBe(`^${expectedVersion}`);
      }
      const edges = [...Object.keys(manifest.dependencies), ...Object.keys(manifest.devDependencies)].filter((name) =>
        known.has(name),
      );
      graph.set(manifest.name, edges);
    }
    expect(findWorkspaceCycle(graph)).toBeUndefined();
  });
});

describe("package manifest metadata and exports", () => {
  it("enforces consistent metadata, sideEffects, hoisted build tooling, and valid exports across all packages", async () => {
    const dirs = await listWorkspacePackageDirs();
    for (const dir of dirs) {
      const manifest = await readManifest(`packages/${dir}/package.json`);
      const pkgDir = path.join(REPO_ROOT, "packages", dir);
      expect(manifest.license).toBe("MIT");
      expect(manifest.publishConfig?.access).toBe("public");
      expect(manifest.bugs?.url).toBe("https://github.com/rand0mC0d3r/i18n-works/issues");
      expect(manifest.homepage).toMatch(/^https:\/\//u);
      expect(manifest.repository?.directory).toBe(`packages/${dir}`);
      expect(manifest.sideEffects).toBeDefined();
      for (const tool of HOISTED_BUILD_DEV_DEPS) {
        expect(Object.hasOwn(manifest.devDependencies, tool)).toBeFalsy();
      }
      expect(findBadExportTypesOrder(manifest)).toStrictEqual([]);
      expect(findMissingDefaultCondition(manifest)).toStrictEqual([]);
      expect(findMissingDistTargets(pkgDir, manifest)).toStrictEqual([]);
    }
  });

  it("exposes each executable name from exactly one package", async () => {
    const dirs = await listWorkspacePackageDirs();
    const manifests = await Promise.all(dirs.map((dir) => readManifest(`packages/${dir}/package.json`)));
    expect(manifests.flatMap((manifest) => binNames(manifest))).toStrictEqual(["i18n-works"]);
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
    expect(manifests).toContain("packages/i18n-works/package.json");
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
