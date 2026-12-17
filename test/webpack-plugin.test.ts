import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import i18nWorks, { createWebpackPlugin } from "@i18n-works/bundler-webpack";
import { createI18nWorksUnplugin } from "@i18n-works/unplugin";
import { webpack } from "webpack";
import type { Compiler, WebpackPluginInstance } from "webpack";

const ENTRY = `import { t } from "virtual:i18n-works";\nconsole.log(t("Save"));\n`;
const CONFIG = `export default { locales: ["en", "de"], sourceLocale: "en" };\n`;
const OPTIONS = { locales: ["en", "de"], sourceLocale: "en" };
// Webpack cannot compile the TypeScript runtime source, and the built runtime is not present in tests, so a stub stands in for it.
const RUNTIME_STUB = `export function formatMessage(message) { return message; }\nexport function formatAutoPluralMessage(message) { return message; }\n`;

async function createProject(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-webpack-"));
  await mkdir(path.join(root, "src"));
  await writeFile(path.join(root, "src", "app.js"), ENTRY);
  await writeFile(path.join(root, "i18n-works.config.js"), CONFIG);
  await writeFile(path.join(root, "runtime-stub.js"), RUNTIME_STUB);
  return root;
}

/** Creates a webpack compiler for the temp project, with the runtime import stubbed out. */
function createCompiler(root: string, plugins: WebpackPluginInstance[]): Compiler {
  return webpack({
    context: root,
    devtool: false,
    entry: path.join(root, "src", "app.js"),
    mode: "development",
    output: { filename: "bundle.js", path: path.join(root, "dist") },
    plugins,
    resolve: { alias: { "@i18n-works/runtime": path.join(root, "runtime-stub.js") } },
  });
}

/** Runs the compiler once, as a build does, and rejects when webpack reports errors. */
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

/** Runs the compiler once, closes it, and returns the emitted bundle text. */
async function buildWith(root: string, compiler: Compiler): Promise<string> {
  try {
    await runOnce(compiler);
  } finally {
    await closeCompiler(compiler);
  }
  return readFile(path.join(root, "dist", "bundle.js"), "utf8");
}

/** Bundles the entry with the given plugins and returns the emitted bundle text. */
async function runBuild(root: string, plugins: WebpackPluginInstance[]): Promise<string> {
  return buildWith(root, createCompiler(root, plugins));
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** Loads the options after a delay, so the entry is transformed before indexing has finished. */
async function slowOptions(): Promise<typeof OPTIONS> {
  await delay(100);
  return OPTIONS;
}

describe("webpack plugin", () => {
  let root: string;

  beforeEach(async () => {
    root = await createProject();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("returns a webpack plugin that takes no options", () => {
    expect(i18nWorks()).toHaveProperty("apply");
    expect(() => i18nWorks({ locales: ["en", "de"] } as never)).toThrow(/no longer takes options/u);
  });

  it("builds an entry that uses the runtime, with options from i18n-works.config.js", async () => {
    await expect(runBuild(root, [i18nWorks()])).resolves.toContain("Save");
  });

  it("transforms the entry when its options load slowly, so webpack transforms it before indexing finishes", async () => {
    const compiler = createCompiler(root, [createI18nWorksUnplugin(slowOptions).webpack()]);
    await expect(buildWith(root, compiler)).resolves.toContain('console.log("Save")');
  });

  it("fails the build when i18n-works.config.js is missing", async () => {
    await rm(path.join(root, "i18n-works.config.js"));
    await expect(runBuild(root, [i18nWorks()])).rejects.toThrow(/i18n-works\.config\.js was not found/u);
  });

  it("loads the options once across rebuilds, as watch mode does", async () => {
    const loadOptions = vi.fn<() => typeof OPTIONS>(() => OPTIONS);
    const compiler = createCompiler(root, [createI18nWorksUnplugin(loadOptions).webpack()]);

    try {
      await runOnce(compiler);
      await runOnce(compiler);
    } finally {
      await closeCompiler(compiler);
    }

    expect(loadOptions).toHaveBeenCalledTimes(1);
  });
});

describe("webpack plugin watch mode", () => {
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
    await buildWith(root, compiler);
    expect(built?.fileDependencies.has(path.join(root, ".i18n-works", "locales", "de.json"))).toBeTruthy();
  });

  it("limits transforms to indexed files when onlyIndexed is enabled", async () => {
    const appPath = path.join(root, "src", "app.js");
    const externalPath = path.join(root, "runtime-stub.js");
    const plugin = createI18nWorksUnplugin(() => OPTIONS, [], { onlyIndexed: true }).raw(undefined, {
      framework: "esbuild",
      versions: {},
    });
    const include = Reflect.get(plugin, "transformInclude") as (id: string) => boolean;

    expect(include(appPath)).toBeFalsy();
    plugin.esbuild?.config?.({ absWorkingDir: root });
    await plugin.buildStart?.call({} as never);

    expect(include(appPath)).toBeTruthy();
    expect(include(`${appPath}?next-loader`)).toBeTruthy();
    expect(include(externalPath)).toBeFalsy();
    expect(createWebpackPlugin({ onlyIndexed: true })).toHaveProperty("apply");
  });
});
