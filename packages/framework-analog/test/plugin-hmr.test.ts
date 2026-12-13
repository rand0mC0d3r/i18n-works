import { rm, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  attachMockServer,
  createTransformContext,
  GERMAN_PROVIDER,
  initPlugin,
  setupExternalTemplateProject,
  setupProject,
} from "./plugin.helpers.js";
import type { HandleHotUpdateHook, TransformObject } from "./plugin.helpers.js";

describe("createAnalogPlugin dev server and HMR", () => {
  it("re-indexes stale disk files during transform and handles component HMR updates", async () => {
    const { appFile, dir } = await setupProject();
    try {
      const { plugin } = await initPlugin(
        dir,
        {
          delivery: "build",
          locale: "de",
          locales: ["en", "de"],
          provider: GERMAN_PROVIDER,
          sourceLocale: "en",
        },
        "serve",
      );
      attachMockServer(plugin);

      const updatedTs = `import { t } from "virtual:i18n-works";\nexport class AppComponent { readonly title = t("Updated heading"); }`;
      await writeFile(appFile, updatedTs, "utf8");

      const transform = plugin.transform as TransformObject;
      const result = await transform.handler.call(createTransformContext(), updatedTs, appFile);
      expect(result?.code).toContain('title = "Updated heading"');

      const handleHotUpdate = plugin.handleHotUpdate as HandleHotUpdateHook;
      await expect(handleHotUpdate({ file: appFile })).resolves.toBeUndefined();
      await expect(handleHotUpdate({ file: path.join(dir, "src/unrelated.ts") })).resolves.toBeUndefined();
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });
});

describe("createAnalogPlugin external template HMR", () => {
  it("watches external templateUrl files and re-syncs owners on template HMR updates", async () => {
    const { dir, htmlFile, tsFile } = await setupExternalTemplateProject();
    try {
      const { ctx, plugin } = await initPlugin(
        dir,
        {
          delivery: "build",
          locale: "de",
          locales: ["en", "de"],
          provider: GERMAN_PROVIDER,
          sourceLocale: "en",
        },
        "serve",
      );
      attachMockServer(plugin);
      expect(ctx.addWatchFile).toHaveBeenCalledWith(htmlFile);

      await writeFile(htmlFile, `<h1>{{ t("Updated hero") }}</h1>`, "utf8");
      const handleHotUpdate = plugin.handleHotUpdate as HandleHotUpdateHook;
      await expect(handleHotUpdate({ file: htmlFile })).resolves.toBeUndefined();

      const compiled = `import { t } from "virtual:i18n-works";\nexport class Hero { t = t; render(ctx) { return ctx.t("Updated hero"); } }`;
      const transform = plugin.transform as TransformObject;
      const result = await transform.handler.call(createTransformContext(), compiled, tsFile);

      expect(result?.code).toContain('return "Updated hero"');
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });
});
