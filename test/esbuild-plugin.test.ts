import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadEsbuildConfig } from "@i18n-works/build";
import { createI18nWorksUnplugin } from "@i18n-works/unplugin";
import { build } from "esbuild";
import type { BuildResult, Plugin } from "esbuild";
import i18nWorks from "i18n-works/esbuild";

const ENTRY = `import { t } from "virtual:i18n-works";\nconsole.log(t("Save"));\n`;
const CONFIG = `export default { locales: ["en", "de"], sourceLocale: "en" };\n`;

async function createProject(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-esbuild-"));
  await writeFile(path.join(root, "app.js"), ENTRY);
  await writeFile(path.join(root, "i18n-works.config.js"), CONFIG);
  return root;
}

function runBuild(root: string, plugin: Plugin): Promise<BuildResult> {
  return build({
    absWorkingDir: root,
    alias: { "@i18n-works/runtime": fileURLToPath(new URL("../packages/runtime/src/index.ts", import.meta.url)) },
    bundle: true,
    entryPoints: [path.join(root, "app.js")],
    logLevel: "silent",
    outfile: path.join(root, "dist", "app.js"),
    plugins: [plugin],
    write: false,
  });
}

describe("esbuild plugin", () => {
  let root: string;

  beforeEach(async () => {
    root = await createProject();
  });

  afterEach(async () => {
    await rm(root, { force: true, recursive: true });
  });

  it("returns a plugin named i18n-works that takes no options", () => {
    expect(i18nWorks()).toMatchObject({ name: "i18n-works" });
    expect(() => i18nWorks({ locales: ["en", "de"] } as never)).toThrow(/no longer takes options/u);
  });

  it("builds an entry that uses the runtime, with options from i18n-works.config.js", async () => {
    const result = await runBuild(root, i18nWorks());
    expect(result.errors).toHaveLength(0);
    expect(result.outputFiles?.[0]?.text).toContain("Save");
  });

  it("fails the build when i18n-works.config.js is missing", async () => {
    await rm(path.join(root, "i18n-works.config.js"));
    await expect(runBuild(root, i18nWorks())).rejects.toThrow(/i18n-works\.config\.js was not found/u);
  });

  it("loads the options once across rebuilds, as watch mode does", async () => {
    const loadOptions = vi.fn<() => { locales: string[]; sourceLocale: string }>(() => ({
      locales: ["en", "de"],
      sourceLocale: "en",
    }));
    const plugin = createI18nWorksUnplugin(loadOptions).esbuild();

    await runBuild(root, plugin);
    await runBuild(root, plugin);

    expect(loadOptions).toHaveBeenCalledTimes(1);
  });
});

describe("loadEsbuildConfig", () => {
  let root: string;

  beforeEach(async () => {
    root = await createProject();
  });

  afterEach(async () => {
    await rm(root, { force: true, recursive: true });
  });

  it("bundles the config file so it can import sibling modules", async () => {
    await mkdir(path.join(root, "config"));
    await writeFile(path.join(root, "config", "locales.js"), `export const locales = ["en", "fr"];\n`);
    await writeFile(
      path.join(root, "i18n-works.config.js"),
      `import { locales } from "./config/locales.js";\nexport default { locales, sourceLocale: "en" };\n`,
    );

    await expect(loadEsbuildConfig(root, { command: "build", mode: "production" })).resolves.toStrictEqual({
      locales: ["en", "fr"],
      sourceLocale: "en",
    });
  });
});
