import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { loadRollupConfig } from "@i18n-works/build";
import { createI18nWorksUnplugin } from "@i18n-works/unplugin";
import i18nWorks from "i18n-works/rollup";
import { rollup } from "rollup";
import type { OutputChunk, Plugin } from "rollup";

const ENTRY = `import { t } from "virtual:i18n-works";\nconsole.log(t("Save"));\n`;
const CONFIG = `export default { locales: ["en", "de"], sourceLocale: "en" };\n`;
const OPTIONS = { locales: ["en", "de"], sourceLocale: "en" };

async function createProject(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-rollup-"));
  await mkdir(path.join(root, "src"));
  await writeFile(path.join(root, "src", "app.js"), ENTRY);
  await writeFile(path.join(root, "i18n-works.config.js"), CONFIG);
  return root;
}

/** Bundles the entry with the plugin and returns the code of the output chunk. */
async function runBuild(root: string, plugin: Plugin): Promise<string> {
  const bundle = await rollup({ input: path.join(root, "src", "app.js"), logLevel: "silent", plugins: [plugin] });
  try {
    const { output } = await bundle.generate({ format: "es" });
    const [entry] = output as [OutputChunk];
    return entry.code;
  } finally {
    await bundle.close();
  }
}

describe("rollup plugin", () => {
  let root: string;

  beforeEach(async () => {
    root = await createProject();
    // Rollup has no working-directory option, so the config is read from the current directory, as the Rollup CLI does.
    vi.spyOn(process, "cwd").mockReturnValue(root);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("returns a plugin named i18n-works that takes no options", () => {
    expect(i18nWorks()).toMatchObject({ name: "i18n-works" });
    expect(() => i18nWorks({ locales: ["en", "de"] } as never)).toThrow(/no longer takes options/u);
  });

  it("builds an entry that uses the runtime, with options from i18n-works.config.js", async () => {
    await expect(runBuild(root, i18nWorks())).resolves.toContain("Save");
  });

  it("fails the build when i18n-works.config.js is missing", async () => {
    await rm(path.join(root, "i18n-works.config.js"));
    await expect(runBuild(root, i18nWorks())).rejects.toThrow(/i18n-works\.config\.js was not found/u);
  });

  it("sends the sync notices to Rollup's log", async () => {
    const onLog = vi.fn<(level: string, log: { message: string }) => void>();
    const bundle = await rollup({ input: path.join(root, "src", "app.js"), onLog, plugins: [i18nWorks()] });
    await bundle.close();

    expect(onLog.mock.calls.map(([level, log]) => [level, log.message])).toContainEqual([
      "info",
      expect.stringContaining("no translation"),
    ]);
  });
});

describe("rollup plugin reporting", () => {
  let root: string;

  beforeEach(async () => {
    root = await createProject();
    vi.spyOn(process, "cwd").mockReturnValue(root);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("reports missing-provider errors and provider warnings through Rollup's hook context", async () => {
    const failPlugin = createI18nWorksUnplugin(() => ({
      failOnMissingProvider: true,
      locales: ["en", "de"],
      sourceLocale: "en",
    })).rollup();
    await expect(runBuild(root, failPlugin)).rejects.toThrow(/Missing 1 de translations/u);

    const onLog = vi.fn<(level: string, log: { message: string }) => void>();
    const warnPlugin = createI18nWorksUnplugin(() => ({
      locales: ["en", "de"],
      provider: {
        translate: (): Promise<Record<string, string>> => Promise.resolve({}),
      },
      sourceLocale: "en",
    })).rollup();
    const bundle = await rollup({ input: path.join(root, "src", "app.js"), onLog, plugins: [warnPlugin] });
    await bundle.close();

    expect(onLog.mock.calls.map(([level, log]) => [level, log.message])).toContainEqual([
      "warn",
      expect.stringContaining("no translation"),
    ]);
  });
});

describe("rollup plugin rebuilds", () => {
  let root: string;

  beforeEach(async () => {
    root = await createProject();
    vi.spyOn(process, "cwd").mockReturnValue(root);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("watches every catalogue, so a hand edit triggers a rebuild", async () => {
    const bundle = await rollup({
      input: path.join(root, "src", "app.js"),
      logLevel: "silent",
      plugins: [i18nWorks()],
    });
    try {
      expect(bundle.watchFiles).toContain(path.join(root, ".i18n-works", "locales", "de.json"));
    } finally {
      await bundle.close();
    }
  });

  it("loads the options once across rebuilds, as watch mode does", async () => {
    const loadOptions = vi.fn<() => typeof OPTIONS>(() => OPTIONS);
    const plugin = createI18nWorksUnplugin(loadOptions).rollup();

    await runBuild(root, plugin);
    await runBuild(root, plugin);

    expect(loadOptions).toHaveBeenCalledTimes(1);
  });

  it("applies an edited config on the next build and recovers from a broken one without a restart", async () => {
    const plugin = i18nWorks();
    await expect(runBuild(root, plugin)).resolves.toContain("Save");

    await writeFile(path.join(root, "i18n-works.config.js"), `export default { locales: "en" };\n`);
    await expect(runBuild(root, plugin)).rejects.toThrow(/invalid options in i18n-works\.config\.js/u);

    await writeFile(path.join(root, "i18n-works.config.js"), CONFIG);
    await expect(runBuild(root, plugin)).resolves.toContain("Save");
  });
});

describe("loadRollupConfig", () => {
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

    await expect(loadRollupConfig(root, { command: "build", mode: "production" })).resolves.toStrictEqual({
      locales: ["en", "fr"],
      sourceLocale: "en",
    });
  });
});
