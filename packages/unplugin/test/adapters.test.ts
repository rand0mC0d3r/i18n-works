import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import type { SourceAdapter } from "@i18n-works/compiler";

import { findOptionalAdapterSpec, loadOptionalAdapter, resolveAdaptersForFile } from "../src/adapters.js";
import type { OptionalAdapterSpec } from "../src/adapters.js";

const VUE_SPEC: OptionalAdapterSpec = {
  exportName: "vueAdapter",
  extensions: [".vue"],
  kind: "Vue",
  packageName: "@i18n-works/framework-vue",
};

const STUB_ADAPTER: SourceAdapter = {
  extensions: [".vue"],
  importSlot: () => ({ format: (imports) => imports, offset: 0 }),
  parse: () => [],
};

function moduleNotFoundError(code: string): Error {
  return Object.assign(new Error("Cannot find package"), { code });
}

async function createAdapterRoot(
  packageName: string,
  exportsField: Record<string, Record<string, string>>,
  source: string,
): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-adapter-root-"));
  const pkgDir = path.join(root, "node_modules", ...packageName.split("/"));
  await mkdir(pkgDir, { recursive: true });
  await writeFile(
    path.join(pkgDir, "package.json"),
    JSON.stringify({ exports: exportsField, name: packageName, type: "module", version: "1.0.0" }),
  );
  await writeFile(path.join(pkgDir, "index.js"), source);
  return root;
}

describe("findOptionalAdapterSpec", () => {
  it("matches Svelte, Vue and Astro extensions", () => {
    expect(findOptionalAdapterSpec("src/App.svelte")?.packageName).toBe("@i18n-works/framework-svelte");
    expect(findOptionalAdapterSpec("src/App.vue")?.packageName).toBe("@i18n-works/framework-vue");
    expect(findOptionalAdapterSpec("src/pages/index.astro")?.packageName).toBe("@i18n-works/framework-astro");
  });

  it("returns undefined for plain JavaScript and TypeScript files", () => {
    expect(findOptionalAdapterSpec("src/App.tsx")).toBeUndefined();
    expect(findOptionalAdapterSpec("src/main.ts")).toBeUndefined();
    expect(findOptionalAdapterSpec("src/index.js")).toBeUndefined();
  });
});

describe("loadOptionalAdapter resolution", () => {
  it("loads an adapter resolved from the project root", async () => {
    const root = await createAdapterRoot(
      "@i18n-works/framework-fake",
      { ".": { default: "./index.js", import: "./index.js" } },
      `export const fakeAdapter = { extensions: [".fake"], importSlot: () => ({ format: (s) => s, offset: 0 }), parse: () => [] };\n`,
    );
    try {
      const adapter = await loadOptionalAdapter(
        { exportName: "fakeAdapter", extensions: [".fake"], kind: "Fake", packageName: "@i18n-works/framework-fake" },
        root,
      );
      expect(adapter.extensions).toStrictEqual([".fake"]);
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("falls back to direct package import when the package is not under root or is ESM-only", async () => {
    const importer = vi.fn<(specifier: string) => Promise<Record<string, unknown>>>(() =>
      Promise.resolve({ vueAdapter: STUB_ADAPTER }),
    );
    await expect(loadOptionalAdapter(VUE_SPEC, "/nonexistent-root", importer)).resolves.toBe(STUB_ADAPTER);
    expect(importer).toHaveBeenCalledWith("@i18n-works/framework-vue");
    const esmRoot = await createAdapterRoot(
      "@i18n-works/framework-vue",
      { ".": { import: "./index.js" } },
      "export const vueAdapter = {};\n",
    );
    try {
      await expect(loadOptionalAdapter(VUE_SPEC, esmRoot, importer)).resolves.toBe(STUB_ADAPTER);
    } finally {
      await rm(esmRoot, { force: true, recursive: true });
    }
  });

  it("rethrows unexpected resolution errors from root", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-adapter-badpkg-"));
    try {
      const pkgDir = path.join(root, "node_modules", "@i18n-works", "framework-vue");
      await mkdir(pkgDir, { recursive: true });
      await writeFile(path.join(pkgDir, "package.json"), "{ invalid json");
      await expect(loadOptionalAdapter(VUE_SPEC, root)).rejects.toThrow(/Invalid package config|JSON/u);
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });
});

describe("loadOptionalAdapter errors", () => {
  it("throws a clear install hint when the package cannot be found", async () => {
    const importer = vi.fn<(specifier: string) => Promise<Record<string, unknown>>>(() =>
      Promise.reject(moduleNotFoundError("ERR_MODULE_NOT_FOUND")),
    );
    await expect(loadOptionalAdapter(VUE_SPEC, "/nonexistent-root", importer)).rejects.toThrow(
      'Vue files need the "@i18n-works/framework-vue" package. Install it with your package manager.',
    );
  });

  it("treats Bun ResolveMessage errors as missing packages", async () => {
    const bunError = Object.assign(new Error("Cannot find module"), { name: "ResolveMessage" });
    const importer = vi.fn<(specifier: string) => Promise<Record<string, unknown>>>(() => Promise.reject(bunError));
    await expect(loadOptionalAdapter(VUE_SPEC, "/nonexistent-root", importer)).rejects.toThrow(
      'Vue files need the "@i18n-works/framework-vue" package.',
    );
  });

  it("rethrows unexpected import errors instead of masking them as missing packages", async () => {
    const importer = vi.fn<(specifier: string) => Promise<Record<string, unknown>>>(() =>
      Promise.reject(new SyntaxError("bad adapter")),
    );
    await expect(loadOptionalAdapter(VUE_SPEC, "/nonexistent-root", importer)).rejects.toThrow("bad adapter");
  });

  it("throws when the loaded package does not export the expected adapter", async () => {
    const importer = vi.fn<(specifier: string) => Promise<Record<string, unknown>>>(() => Promise.resolve({}));
    await expect(loadOptionalAdapter(VUE_SPEC, "/nonexistent-root", importer)).rejects.toThrow(
      'package "@i18n-works/framework-vue" does not export "vueAdapter".',
    );
  });
});

describe("resolveAdaptersForFile", () => {
  it("returns explicit adapters unchanged for JS/TS files without calling the importer", async () => {
    const cache = new Map<string, Promise<SourceAdapter>>();
    const importer = vi.fn<(specifier: string) => Promise<Record<string, unknown>>>();
    const result = await resolveAdaptersForFile("src/App.tsx", "/root", [], cache, importer);
    expect(result).toStrictEqual([]);
    expect(importer).not.toHaveBeenCalled();
  });

  it("prefers an explicit adapter over loading the optional package", async () => {
    const cache = new Map<string, Promise<SourceAdapter>>();
    const importer = vi.fn<(specifier: string) => Promise<Record<string, unknown>>>();
    const result = await resolveAdaptersForFile("src/App.vue", "/root", [STUB_ADAPTER], cache, importer);
    expect(result).toStrictEqual([STUB_ADAPTER]);
    expect(importer).not.toHaveBeenCalled();
  });

  it("loads and caches optional adapters across calls", async () => {
    const cache = new Map<string, Promise<SourceAdapter>>();
    const importer = vi.fn<(specifier: string) => Promise<Record<string, unknown>>>(() =>
      Promise.resolve({ vueAdapter: STUB_ADAPTER }),
    );
    const resolvePackage = vi.fn<() => string | undefined>(() => undefined);
    const first = await resolveAdaptersForFile("src/A.vue", "/root", [], cache, importer, resolvePackage);
    const second = await resolveAdaptersForFile("src/B.vue", "/root", [], cache, importer, resolvePackage);
    expect(first).toStrictEqual([STUB_ADAPTER]);
    expect(second).toStrictEqual([STUB_ADAPTER]);
    expect(importer).toHaveBeenCalledTimes(1);
  });

  it("evicts a failed load from the cache so a subsequent call can succeed", async () => {
    const cache = new Map<string, Promise<SourceAdapter>>();
    const importer = vi
      .fn<(specifier: string) => Promise<Record<string, unknown>>>()
      .mockRejectedValueOnce(moduleNotFoundError("ERR_MODULE_NOT_FOUND"))
      .mockResolvedValueOnce({ vueAdapter: STUB_ADAPTER });
    const resolvePackage = vi.fn<() => string | undefined>(() => undefined);
    await expect(resolveAdaptersForFile("src/A.vue", "/root", [], cache, importer, resolvePackage)).rejects.toThrow(
      "@i18n-works/framework-vue",
    );
    const recovered = await resolveAdaptersForFile("src/A.vue", "/root", [], cache, importer, resolvePackage);
    expect(recovered).toStrictEqual([STUB_ADAPTER]);
    expect(importer).toHaveBeenCalledTimes(2);
  });
});
