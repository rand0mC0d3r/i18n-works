import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { resolveRuntimePackage } from "../src/shared.js";

describe("resolveRuntimePackage", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-parcel-resolve-"));
  });

  afterEach(async () => {
    await rm(root, { force: true, recursive: true });
  });

  it("resolves from the package anchor first, falls back to projectRoot, and returns undefined when absent", async () => {
    expect(resolveRuntimePackage(root)).toMatch(/runtime/u);
    expect(resolveRuntimePackage(root, path.join(root, "missing.cjs"))).toBeUndefined();

    const fakeRuntime = path.join(root, "node_modules", "@i18n-works", "runtime");
    await mkdir(fakeRuntime, { recursive: true });
    await writeFile(
      path.join(fakeRuntime, "package.json"),
      JSON.stringify({ main: "./index.js", name: "@i18n-works/runtime", version: "1.0.0" }),
    );
    await writeFile(path.join(fakeRuntime, "index.js"), "export {};\n");

    expect(resolveRuntimePackage(root, "")).toBe(path.join(fakeRuntime, "index.js"));
  });
});
