import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { resolveRuntimePackage } from "../src/shared.js";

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

describe("resolveRuntimePackage", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-parcel-resolve-"));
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
