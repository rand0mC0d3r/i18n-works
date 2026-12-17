import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { FORMAT_MODULE } from "@i18n-works/compiler";
import { createI18nWorksUnplugin } from "@i18n-works/unplugin";

import bunPlugin from "../bun.js";
import esbuildPlugin, { loadEsbuildConfig } from "../esbuild.js";
import * as rootExports from "../index.js";
import rollupPlugin, { loadRollupConfig } from "../rollup.js";
import rspackPlugin from "../rspack.js";
import vitePlugin, { loadViteConfig } from "../vite.js";
import webpackPlugin, { createWebpackPlugin } from "../webpack.js";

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

  it("keeps the root entry bundler-neutral with no default Vite export", () => {
    expect("default" in rootExports).toBeFalsy();
    expect(rootExports.hosted).toBeTypeOf("function");
    expect(rootExports.tpick).toBeTypeOf("function");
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

  it("exposes each bundler plugin subpath and rejects legacy inline options", () => {
    vi.stubGlobal("Bun", { semver: { satisfies: () => true }, version: "1.4.5" });

    expect(vitePlugin()).toMatchObject({ name: "i18n-works" });
    expect(loadViteConfig).toBeTypeOf("function");
    expect(() => vitePlugin({ locales: ["en"] } as never)).toThrow(/no longer takes options/u);

    expect(esbuildPlugin()).toMatchObject({ name: "i18n-works" });
    expect(loadEsbuildConfig).toBeTypeOf("function");
    expect(() => esbuildPlugin({ locales: ["en"] } as never)).toThrow(/no longer takes options/u);

    expect(rollupPlugin()).toMatchObject({ name: "i18n-works" });
    expect(loadRollupConfig).toBeTypeOf("function");
    expect(() => rollupPlugin({ locales: ["en"] } as never)).toThrow(/no longer takes options/u);

    expect(webpackPlugin()).toHaveProperty("apply");
    expect(createWebpackPlugin({ onlyIndexed: true })).toHaveProperty("apply");
    expect(() => webpackPlugin({ locales: ["en"] } as never)).toThrow(/no longer takes options/u);

    expect(rspackPlugin()).toHaveProperty("apply");
    expect(() => rspackPlugin({ locales: ["en"] } as never)).toThrow(/no longer takes options/u);

    expect(bunPlugin()).toMatchObject({ name: "i18n-works" });
    expect(() => bunPlugin({ locales: ["en"] } as never)).toThrow(/no longer takes options/u);
  });
});
