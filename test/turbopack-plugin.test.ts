import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import defaultLoader from "@i18n-works/next/loader";
import { formatMessage } from "@i18n-works/next/runtime";
import defaultRuntimeLoader from "@i18n-works/next/runtime-loader";
import i18nWorks, {
  createTurbopackLoader,
  createTurbopackRuntimeLoader,
  TURBOPACK_RUNTIME_GLOB,
  TURBOPACK_SOURCE_GLOB,
  withTurbopack,
} from "@i18n-works/next/turbopack";
import type { TurbopackLoader, TurbopackLoaderContext } from "@i18n-works/next/turbopack";
import { VIRTUAL_RUNTIME_PLACEHOLDER } from "@i18n-works/next/virtual-runtime";

const ENTRY = `import { t } from "virtual:i18n-works";\nconsole.log(t("Save"));\n`;
const PLAIN_FILE = `export const answer = 42;\n`;
const CONFIG = `export default { locales: ["en", "de"], sourceLocale: "en", failOnMissingProvider: false };\n`;
const OPTIONS = { failOnMissingProvider: false, locales: ["en", "de"], sourceLocale: "en" };

interface LoaderRunResult {
  code: Buffer | string | undefined;
  dependencies: string[];
  map: unknown;
  warnings: Error[];
}

async function createProject(entry = ENTRY, config = CONFIG): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-turbopack-"));
  await mkdir(path.join(root, "src"));
  await writeFile(path.join(root, "src", "app.js"), entry);
  await writeFile(path.join(root, "i18n-works.config.js"), config);
  return root;
}

function invokeLoader(
  loader: TurbopackLoader,
  source: Buffer | string,
  overrides: Partial<Omit<TurbopackLoaderContext, "async">> = {},
): Promise<LoaderRunResult> {
  const dependencies: string[] = [];
  const warnings: Error[] = [];
  return new Promise((resolve, reject) => {
    const context: TurbopackLoaderContext = {
      addDependency: (file: string) => {
        dependencies.push(file);
      },
      async: () => (error, content, sourceMap) => {
        if (error === null) resolve({ code: content, dependencies, map: sourceMap, warnings });
        else reject(error);
      },
      emitWarning: (warning: Error) => {
        warnings.push(warning);
      },
      ...overrides,
    };
    loader.call(context, source);
  });
}

function invokeMinimalLoader(
  loader: TurbopackLoader,
  source: Buffer | string,
  overrides: Partial<Omit<TurbopackLoaderContext, "async">> = {},
): Promise<LoaderRunResult> {
  return new Promise((resolve, reject) => {
    const context: TurbopackLoaderContext = {
      async: () => (error, content, sourceMap) => {
        if (error === null) resolve({ code: content, dependencies: [], map: sourceMap, warnings: [] });
        else reject(error);
      },
      ...overrides,
    };
    loader.call(context, source);
  });
}

describe("turbopack plugin config", () => {
  it("returns Turbopack resolveAlias and loader rules and rejects legacy options", () => {
    const config = i18nWorks();
    expect(config.resolveAlias).toStrictEqual({
      "virtual:i18n-works": "@i18n-works/next/virtual-runtime",
    });
    expect(VIRTUAL_RUNTIME_PLACEHOLDER).toBeTruthy();
    expect(config.rules?.[TURBOPACK_SOURCE_GLOB]).toBeDefined();
    expect(config.rules?.[TURBOPACK_RUNTIME_GLOB]).toBeDefined();
    expect(() => i18nWorks({ locales: ["en", "de"] } as never)).toThrow(/no longer takes options/u);
  });

  it("merges cleanly with existing Turbopack rules and aliases via withTurbopack", () => {
    const empty = withTurbopack();
    expect(empty.resolveAlias?.["virtual:i18n-works"]).toBe("@i18n-works/next/virtual-runtime");

    const singleRule = { as: "*.js", loaders: ["custom-loader"] };
    const mergedSingle = withTurbopack({
      resolveAlias: { "@ui": "./src/ui" },
      rules: {
        "*.svg": { as: "*.js", loaders: ["@svgr/webpack"] },
        [TURBOPACK_SOURCE_GLOB]: singleRule,
      },
    });
    expect(mergedSingle.resolveAlias?.["@ui"]).toBe("./src/ui");
    expect(mergedSingle.resolveAlias?.["virtual:i18n-works"]).toBe("@i18n-works/next/virtual-runtime");
    expect(mergedSingle.rules?.["*.svg"]).toBeDefined();
    expect(Array.isArray(mergedSingle.rules?.[TURBOPACK_SOURCE_GLOB])).toBeTruthy();

    const mergedArray = withTurbopack({
      rules: { [TURBOPACK_SOURCE_GLOB]: [singleRule] },
    });
    expect(Array.isArray(mergedArray.rules?.[TURBOPACK_SOURCE_GLOB])).toBeTruthy();
  });
});

describe("turbopack transform loader", () => {
  let root: string;

  beforeEach(async () => {
    root = await createProject();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("transforms matching sources from string or Buffer, emits sourcemaps, and registers watch dependencies", async () => {
    const loader = createTurbopackLoader();
    const result = await invokeLoader(loader, Buffer.from(ENTRY, "utf8"), {
      resourcePath: path.join(root, "src", "app.js"),
      rootContext: root,
      sourceMap: true,
    });

    expect(result.code).toContain('console.log("Save")');
    expect(result.map).toBeDefined();
    expect(result.dependencies).toContain(path.join(root, ".i18n-works", "locales", "de.json"));
    expect(result.dependencies).toContain(path.join(root, "i18n-works.config.js"));

    const untouched = await invokeLoader(loader, PLAIN_FILE, {
      resourcePath: path.join(root, "src", "plain.js"),
      rootContext: root,
    });
    expect(untouched.code).toBe(PLAIN_FILE);
  });

  it("reloads options when config files change on disk", async () => {
    const loadOptions = vi.fn<() => typeof OPTIONS>(() => OPTIONS);
    const loader = createTurbopackLoader(loadOptions);
    const appPath = path.join(root, "src", "app.js");

    await invokeLoader(loader, ENTRY, { resourcePath: appPath, rootContext: root });
    await invokeLoader(loader, ENTRY, { resourcePath: appPath, rootContext: root });
    expect(loadOptions).toHaveBeenCalledTimes(1);

    await writeFile(
      path.join(root, "i18n-works.config.js"),
      `export default { locales: ["en", "de", "fr"], sourceLocale: "en", failOnMissingProvider: false };\n`,
    );
    await invokeLoader(loader, ENTRY, { resourcePath: appPath, rootContext: root });
    expect(loadOptions).toHaveBeenCalledTimes(2);
  });
});

describe("turbopack runtime loader and CJS wrappers", () => {
  let root: string;

  beforeEach(async () => {
    root = await createProject();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("generates virtual:i18n-works with relative catalogue imports and registers watch dependencies", async () => {
    const runtimeLoader = createTurbopackRuntimeLoader();
    const result = await invokeLoader(runtimeLoader, "export {};\n", {
      resourcePath: path.join(root, "virtual-runtime.js"),
      rootContext: root,
    });
    expect(result.code).toContain('import("./.i18n-works/locales/de.json")');
    expect(result.dependencies).toContain(path.join(root, ".i18n-works", "locales", "de.json"));
    expect(result.dependencies).toContain(path.join(root, "i18n-works.config.js"));
    await expect(invokeLoader(runtimeLoader, "export {};\n", { rootContext: root })).resolves.toHaveProperty(
      "code",
      expect.stringContaining('import("./.i18n-works/locales/de.json")'),
    );
  });

  it("delegates from the default CJS loader wrappers to the ESM loaders", async () => {
    const transformed = await invokeLoader(defaultLoader, ENTRY, {
      resourcePath: path.join(root, "src", "app.js"),
      rootContext: root,
    });
    expect(transformed.code).toContain('console.log("Save")');

    const runtime = await invokeLoader(defaultRuntimeLoader, "export {};\n", {
      resourcePath: path.join(root, "virtual-runtime.js"),
      rootContext: root,
    });
    expect(runtime.code).toContain('import("./.i18n-works/locales/de.json")');
    await expect(
      invokeMinimalLoader(defaultLoader, ENTRY, {
        resourcePath: path.join(root, "src", "app.js"),
        rootContext: root,
        sourceMap: true,
      }),
    ).resolves.toHaveProperty("code", expect.stringContaining('console.log("Save")'));
    await expect(invokeMinimalLoader(defaultLoader, PLAIN_FILE)).rejects.toThrow(/i18n-works\.config\.js/u);
    await expect(invokeMinimalLoader(defaultRuntimeLoader, "")).rejects.toThrow(/i18n-works\.config\.js/u);
  });
});

describe("turbopack runtime subpath", () => {
  it("rewrites compiler runtime imports to @i18n-works/next/runtime", async () => {
    const source = `import { t } from "virtual:i18n-works";\nconsole.log(t("Hello {name}", { name: "Ada" }));\n`;
    const root = await createProject(source);
    try {
      const result = await invokeLoader(createTurbopackLoader(), source, {
        resourcePath: path.join(root, "src", "app.js"),
        rootContext: root,
      });
      expect(result.code).toContain('from "@i18n-works/next/runtime"');
      const runtime = await invokeLoader(createTurbopackRuntimeLoader(), "export {};\n", { rootContext: root });
      expect(runtime.code).toContain('from "@i18n-works/next/runtime"');
      expect(formatMessage("Hello {name}", "en", { name: "Ada" })).toBe("Hello Ada");
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });
});

describe("turbopack loader error handling", () => {
  let root: string;

  beforeEach(async () => {
    root = await createProject();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    await rm(root, { force: true, recursive: true });
  });

  it("reports missing config, invalid locale, and loader errors through the async callback", async () => {
    const loader = createTurbopackLoader();
    const runtimeLoader = createTurbopackRuntimeLoader();
    const appPath = path.join(root, "src", "app.js");

    await rm(path.join(root, "i18n-works.config.js"));
    await expect(invokeLoader(loader, ENTRY, { resourcePath: appPath, rootContext: root })).rejects.toThrow(
      /i18n-works\.config\.js was not found/u,
    );
    await expect(invokeLoader(runtimeLoader, "", { rootContext: root })).rejects.toThrow(
      /i18n-works\.config\.js was not found/u,
    );

    await writeFile(path.join(root, "i18n-works.config.js"), CONFIG);
    vi.stubEnv("I18N_WORKS_LOCALE", "ja");
    await expect(invokeLoader(loader, ENTRY, { resourcePath: appPath, rootContext: root })).rejects.toThrow(
      /locale "ja" is not one of the configured locales/u,
    );
    vi.unstubAllEnvs();

    const strictLoader = createTurbopackLoader(() => ({
      failOnMissingProvider: true,
      locales: ["en", "de"],
      sourceLocale: "en",
    }));
    await expect(invokeLoader(strictLoader, ENTRY, { resourcePath: appPath, rootContext: root })).rejects.toThrow(
      /provider/u,
    );

    const nonErrorLoader = createTurbopackLoader(() => Promise.reject(new Error("loader-boom")));
    await expect(invokeMinimalLoader(nonErrorLoader, ENTRY, { rootContext: root })).rejects.toThrow(/loader-boom/u);
    const nonErrorRuntime = createTurbopackRuntimeLoader(() => Promise.reject(new Error("runtime-failure")));
    await expect(invokeMinimalLoader(nonErrorRuntime, "", { rootContext: root })).rejects.toThrow(/runtime-failure/u);
  });
});
