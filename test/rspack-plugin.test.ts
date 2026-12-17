import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import i18nWorks from "@i18n-works/bundler-rspack";
import { createI18nWorksUnplugin } from "@i18n-works/unplugin";
import { rspack } from "@rspack/core";
import type { Compiler, RspackPluginInstance } from "@rspack/core";

const ENTRY = `import { t } from "virtual:i18n-works";\nconsole.log(t("Save"));\n`;
const CONFIG = `export default { locales: ["en", "de"], sourceLocale: "en" };\n`;
const OPTIONS = { locales: ["en", "de"], sourceLocale: "en" };
// Rspack cannot compile the TypeScript runtime source, and the built runtime is not present in tests, so a stub stands in for it.
const RUNTIME_STUB = `export function formatMessage(message) { return message; }\nexport function formatAutoPluralMessage(message) { return message; }\n`;

async function createProject(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-rspack-"));
  await mkdir(path.join(root, "src"));
  await writeFile(path.join(root, "src", "app.js"), ENTRY);
  await writeFile(path.join(root, "i18n-works.config.js"), CONFIG);
  await writeFile(path.join(root, "runtime-stub.js"), RUNTIME_STUB);
  return root;
}

/** Creates an rspack compiler for the temp project, with the runtime import stubbed out. */
function createCompiler(root: string, plugins: RspackPluginInstance[]): Compiler {
  return rspack({
    context: root,
    devtool: false,
    entry: path.join(root, "src", "app.js"),
    mode: "development",
    output: { filename: "bundle.js", path: path.join(root, "dist") },
    plugins,
    resolve: { alias: { "@i18n-works/runtime": path.join(root, "runtime-stub.js") } },
  });
}

/** Runs the compiler once, as a build does, and rejects when rspack reports errors. */
async function runOnce(compiler: Compiler): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    compiler.run((error, stats) => {
      if (error) {
        reject(error);
      } else if (stats?.hasErrors() === true) {
        reject(new Error(stats.toString({ all: false, errors: true })));
      } else {
        resolve();
      }
    });
  });
}

async function closeCompiler(compiler: Compiler): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    compiler.close((error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

/** Bundles the entry with the given plugins and returns the emitted bundle text. */
async function runBuild(root: string, plugins: RspackPluginInstance[]): Promise<string> {
  const compiler = createCompiler(root, plugins);
  try {
    await runOnce(compiler);
  } finally {
    await closeCompiler(compiler);
  }
  return readFile(path.join(root, "dist", "bundle.js"), "utf8");
}

describe("rspack plugin", () => {
  let root: string;

  beforeEach(async () => {
    root = await createProject();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("returns an rspack plugin that takes no options", () => {
    expect(i18nWorks()).toHaveProperty("apply");
    expect(() => i18nWorks({ locales: ["en", "de"] } as never)).toThrow(/no longer takes options/u);
  });

  it("builds an entry that uses the runtime, with options from i18n-works.config.js", async () => {
    await expect(runBuild(root, [i18nWorks()])).resolves.toContain("Save");
  });

  it("fails the build when i18n-works.config.js is missing", async () => {
    await rm(path.join(root, "i18n-works.config.js"));
    await expect(runBuild(root, [i18nWorks()])).rejects.toThrow(/i18n-works\.config\.js was not found/u);
  });

  it("loads the options once across rebuilds, as watch mode does", async () => {
    const loadOptions = vi.fn<() => typeof OPTIONS>(() => OPTIONS);
    const compiler = createCompiler(root, [createI18nWorksUnplugin(loadOptions).rspack()]);

    try {
      await runOnce(compiler);
      await runOnce(compiler);
    } finally {
      await closeCompiler(compiler);
    }

    expect(loadOptions).toHaveBeenCalledTimes(1);
  });
});

describe("rspack plugin watch mode", () => {
  let root: string;

  beforeEach(async () => {
    root = await createProject();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("watches every catalogue, so a hand edit triggers a rebuild", async () => {
    const compiler = createCompiler(root, [i18nWorks()]);
    let built: undefined | { fileDependencies: { has(file: string): boolean } };
    compiler.hooks.done.tap("test", ({ compilation }) => {
      built = compilation;
    });
    try {
      await runOnce(compiler);
    } finally {
      await closeCompiler(compiler);
    }
    expect(built?.fileDependencies.has(path.join(root, ".i18n-works", "locales", "de.json"))).toBeTruthy();
  });
});
