import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { resolveInstalledPackage, resolvePackageEntry, resolveRuntimePackage } from "../src/module-resolve.js";

const BUILT_CORE_ENTRY = fileURLToPath(new URL("../../core/dist/index.js", import.meta.url));

function isExpectedCoreId(resolved: string | undefined): boolean {
  return existsSync(BUILT_CORE_ENTRY)
    ? typeof resolved === "string" && resolved.includes("core")
    : resolved === undefined;
}

async function writeFakeRuntime(baseDir: string): Promise<string> {
  const dir = path.join(baseDir, "node_modules", "@i18n-works", "runtime");
  await mkdir(dir, { recursive: true });
  await writeFile(
    path.join(dir, "package.json"),
    JSON.stringify({ main: "./index.js", name: "@i18n-works/runtime", version: "1.0.0" }),
  );
  const entry = path.join(dir, "index.js");
  await writeFile(entry, "export {};\n");
  return entry;
}

describe("resolveInstalledPackage", () => {
  it("resolves and caches installed packages, and returns undefined for missing ones", () => {
    const first = resolveInstalledPackage("@i18n-works/core");
    expect(isExpectedCoreId(first)).toBeTruthy();
    expect(resolveInstalledPackage("@i18n-works/core")).toBe(first);

    expect(resolveInstalledPackage("@i18n-works/does-not-exist-test")).toBeUndefined();
    expect(resolveInstalledPackage("@i18n-works/does-not-exist-test")).toBeUndefined();
  });
});

describe("resolvePackageEntry", () => {
  it("resolves and caches package entry paths", () => {
    const first = resolvePackageEntry("@i18n-works/runtime");
    expect(first).toMatch(/runtime/u);
    expect(resolvePackageEntry("@i18n-works/runtime")).toBe(first);
  });
});

describe("resolveRuntimePackage", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-runtime-resolve-"));
  });

  afterEach(async () => {
    await rm(root, { force: true, recursive: true });
  });

  it("resolves from the package anchor first, falls back to projectRoot, and returns undefined when absent", async () => {
    expect(resolveRuntimePackage(root, path.join(root, "missing.cjs"))).toBeUndefined();

    const projectRuntime = await writeFakeRuntime(root);
    expect(resolveRuntimePackage(root)).toMatch(/runtime/u);
    expect(resolveRuntimePackage(root, "")).toBe(projectRuntime);
    expect(resolveRuntimePackage(root, path.join(root, "missing.cjs"))).toBe(projectRuntime);

    const pluginDir = path.join(root, "plugin-pkg");
    const pluginRuntime = await writeFakeRuntime(pluginDir);
    expect(resolveRuntimePackage(root, path.join(pluginDir, "dist", "resolver.cjs"))).toBe(pluginRuntime);
  });
});
