import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { RUNTIME_MODULE_ID } from "@i18n-works/build";
import { FORMAT_MODULE, RUNTIME_MODULE } from "@i18n-works/compiler";
import type { Plugin } from "vite";

import i18nWorks from "../src/index.js";
import { createTransformContext, GERMAN_PROVIDER, initPlugin, setupProject } from "./plugin.helpers.js";
import type { LoadHook, ResolveIdHook, TransformObject } from "./plugin.helpers.js";

const BUILT_RUNTIME_ENTRY = fileURLToPath(new URL("../../runtime/dist/index.js", import.meta.url));

function isExpectedRuntimeId(resolved: string | undefined): boolean {
  return existsSync(BUILT_RUNTIME_ENTRY)
    ? typeof resolved === "string" && resolved.includes("runtime")
    : resolved === undefined;
}

const COMPILED_APP_JS = `
import { t, tt, tauto } from "virtual:i18n-works";
import * as i0 from "@angular/core";
export class AppComponent {
  t = t;
  tt = tt;
  title = t("Welcome to Analog");
  hint = tauto("Dashboard", "Nav heading");
  summary(count) {
    return tt("{count} items", { count });
  }
  static ɵcmp = i0.ɵɵdefineComponent({
    template: function AppComponent_Template(rf, ctx) {
      if (rf & 2) {
        i0.ɵɵtextInterpolate(ctx.t("Welcome to Analog"));
      }
    }
  });
}
`;

describe("i18nWorks default export", () => {
  it("rejects legacy arguments and creates a post-order AnalogJS Vite plugin", () => {
    expect(() => (i18nWorks as (...args: unknown[]) => Plugin)({ locales: ["en"] })).toThrow(
      "i18nWorks() no longer takes options",
    );
    const plugin = i18nWorks();
    const transform = plugin.transform as TransformObject;

    expect(plugin.name).toBe("i18n-works-analog");
    expect(transform.order).toBe("post");
  });
});

describe("createAnalogPlugin module resolution", () => {
  it("resolves virtual and runtime modules and serves the runtime module", async () => {
    const { dir } = await setupProject();
    try {
      const { plugin } = await initPlugin(dir, {
        delivery: "build",
        locale: "de",
        locales: ["en", "de"],
        provider: GERMAN_PROVIDER,
        sourceLocale: "en",
      });
      const resolveId = plugin.resolveId as ResolveIdHook;
      const load = plugin.load as LoadHook;

      expect(resolveId(RUNTIME_MODULE)).toBe(RUNTIME_MODULE_ID);
      expect(resolveId(RUNTIME_MODULE_ID)).toBe(RUNTIME_MODULE_ID);
      expect(isExpectedRuntimeId(resolveId(FORMAT_MODULE))).toBeTruthy();
      expect(resolveId("./other.ts")).toBeUndefined();
      expect(load(RUNTIME_MODULE_ID)).toContain("export function t(");
      expect(load("./other.ts")).toBeUndefined();
      (plugin.closeBundle as () => void)();
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });
});

describe("createAnalogPlugin build transforms", () => {
  it("rewrites compiled Angular JS in build mode and skips untransformable inputs", async () => {
    const { appFile, dir } = await setupProject();
    try {
      const { plugin } = await initPlugin(dir, {
        delivery: "build",
        locale: "de",
        locales: ["en", "de"],
        provider: GERMAN_PROVIDER,
        sourceLocale: "en",
      });
      const transform = plugin.transform as TransformObject;
      const tCtx = createTransformContext();
      const result = await transform.handler.call(tCtx, COMPILED_APP_JS, `${appFile}?v=1`);

      expect(result?.code).toContain('title = "[de] Welcome to Analog"');
      expect(result?.code).toContain('hint = "[de] Dashboard"');
      expect(result?.code).toContain('i0.ɵɵtextInterpolate("[de] Welcome to Analog")');
      expect(result?.code).toContain("__i18nWorksFormatAutoPlural");
      expect(result?.map).not.toBeNull();
      expect(tCtx.warn).not.toHaveBeenCalled();

      await expect(transform.handler.call(tCtx, COMPILED_APP_JS, "/other.ts")).resolves.toBeNull();
      await expect(transform.handler.call(tCtx, "export const x = 1;", appFile)).resolves.toBeNull();
      await expect(
        transform.handler.call(
          tCtx,
          `import { getLocale } from "virtual:i18n-works"; export const x = getLocale();`,
          appFile,
        ),
      ).resolves.toBeNull();
      await expect(
        transform.handler.call(
          tCtx,
          `import { t } from "virtual:i18n-works"; export const x = t("Not indexed");`,
          appFile,
        ),
      ).resolves.toBeNull();
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });
});

describe("createAnalogPlugin runtime delivery", () => {
  it("emits runtime lookup calls in runtime delivery mode", async () => {
    const { appFile, dir } = await setupProject();
    try {
      const { plugin } = await initPlugin(dir, {
        delivery: "runtime",
        locales: ["en", "de"],
        provider: GERMAN_PROVIDER,
        sourceLocale: "en",
      });
      const compiledJs = `import { t } from "virtual:i18n-works";\nexport class A { title = t("Welcome to Analog"); }`;
      const transform = plugin.transform as TransformObject;
      const result = await transform.handler.call(createTransformContext(), compiledJs, appFile);

      expect(result?.code).toContain('import { lookup as __i18nWorksT } from "virtual:i18n-works";');
      expect(result?.code).toContain('__i18nWorksT("msg_');
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });
});
