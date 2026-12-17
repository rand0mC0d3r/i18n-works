import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { FORMAT_MODULE } from "@i18n-works/compiler";
import { createI18nWorksUnplugin } from "@i18n-works/unplugin";
import * as rootExports from "i18n-works";
import bunPlugin from "i18n-works/bun";
import * as compilerExports from "i18n-works/compiler";
import * as esbuildExports from "i18n-works/esbuild";
import * as rollupExports from "i18n-works/rollup";
import rspackPlugin from "i18n-works/rspack";
import * as viteExports from "i18n-works/vite";
import * as webpackExports from "i18n-works/webpack";

/** Built runtime entry path; absent on a clean checkout before `bun run build`. */
const BUILT_RUNTIME_ENTRY = fileURLToPath(new URL("../packages/runtime/dist/index.js", import.meta.url));

function isExpectedRuntimeId(resolved: string | undefined): boolean {
  return existsSync(BUILT_RUNTIME_ENTRY)
    ? typeof resolved === "string" && resolved.includes("runtime")
    : resolved === undefined;
}

describe("i18n-works umbrella entry points", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps the root entry bundler-neutral and free of runtime/compiler eager imports", () => {
    const sampleConfig = { locales: ["en", "de"], sourceLocale: "en" };
    expect("default" in rootExports).toBeFalsy();
    expect("tpick" in rootExports).toBeFalsy();
    expect("extractMessages" in rootExports).toBeFalsy();
    expect(rootExports.hosted).toBeTypeOf("function");
    expect(rootExports.defineConfig).toBeTypeOf("function");
    expect(rootExports.defineConfig(sampleConfig)).toBe(sampleConfig);
  });

  it("exposes compiler utilities on the dedicated i18n-works/compiler subpath", () => {
    expect(compilerExports.extractMessages).toBeTypeOf("function");
    expect(compilerExports.parseSource).toBeTypeOf("function");
    expect(compilerExports.transformSource).toBeTypeOf("function");
    expect(compilerExports.findAdapter).toBeTypeOf("function");
  });
});

describe("i18n-works bundler subpaths", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("resolves FORMAT_MODULE (@i18n-works/runtime) directly inside unplugin", () => {
    const plugin = createI18nWorksUnplugin(() => ({ locales: ["en"], sourceLocale: "en" })).raw(undefined, {
      framework: "vite",
      versions: {},
    });
    const resolveId = plugin.resolveId as (id: string) => string | undefined;
    expect(isExpectedRuntimeId(resolveId(FORMAT_MODULE))).toBeTruthy();
    expect(resolveId("unrelated-package")).toBeUndefined();
  });

  it("exposes each bundler plugin subpath without leaking internal loaders or helpers", () => {
    vi.stubGlobal("Bun", { semver: { satisfies: () => true }, version: "1.4.5" });

    expect(viteExports.default()).toMatchObject({ name: "i18n-works" });
    expect("loadViteConfig" in viteExports).toBeFalsy();
    expect(() => viteExports.default({ locales: ["en"] } as never)).toThrow(/no longer takes options/u);

    expect(esbuildExports.default()).toMatchObject({ name: "i18n-works" });
    expect("loadEsbuildConfig" in esbuildExports).toBeFalsy();
    expect(() => esbuildExports.default({ locales: ["en"] } as never)).toThrow(/no longer takes options/u);

    expect(rollupExports.default()).toMatchObject({ name: "i18n-works" });
    expect("loadRollupConfig" in rollupExports).toBeFalsy();
    expect(() => rollupExports.default({ locales: ["en"] } as never)).toThrow(/no longer takes options/u);

    expect(webpackExports.default()).toHaveProperty("apply");
    expect("createWebpackPlugin" in webpackExports).toBeFalsy();
    expect(() => webpackExports.default({ locales: ["en"] } as never)).toThrow(/no longer takes options/u);

    expect(rspackPlugin()).toHaveProperty("apply");
    expect(() => rspackPlugin({ locales: ["en"] } as never)).toThrow(/no longer takes options/u);

    expect(bunPlugin()).toMatchObject({ name: "i18n-works" });
    expect(() => bunPlugin({ locales: ["en"] } as never)).toThrow(/no longer takes options/u);
  });
});
