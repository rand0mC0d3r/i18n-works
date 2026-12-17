import { mkdir, rm, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import i18nWorks, {
  createParcelrc,
  createParcelResolver,
  createParcelTransformer,
  PARCEL_SOURCE_GLOB,
  VIRTUAL_RUNTIME_FILE,
} from "@i18n-works/bundler-parcel";
import defaultParcelResolver from "@i18n-works/bundler-parcel/resolver";
import defaultParcelTransformer from "@i18n-works/bundler-parcel/transformer";
import SourceMap from "@parcel/source-map";

import {
  buildParcelPlugins,
  CONFIG,
  createLogger,
  createParcelProject,
  ENTRY,
  OPTIONS,
  readPluginConfig,
  runAssetTransform,
  runParcelBuild,
  RUNTIME_CONFIG,
  RUNTIME_ENTRY,
  RUNTIME_STUB,
  seedGermanTranslation,
} from "./parcel-plugin.helpers";
import type { ResolverConfigShape, TransformerConfigShape } from "./parcel-plugin.helpers";

describe("parcel plugin config", () => {
  let root: string;

  beforeEach(async () => {
    root = await createParcelProject();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("returns a Parcel 2 plugin bundle and rejects legacy options", () => {
    const plugin = i18nWorks();
    expect(plugin.resolverPath).toMatch(/resolver\.cjs$/u);
    expect(plugin.transformerPath).toMatch(/transformer\.cjs$/u);
    expect(readPluginConfig(plugin.resolver)).toBeDefined();
    expect(readPluginConfig(plugin.transformer)).toBeDefined();
    expect(readPluginConfig(defaultParcelResolver)).toBeDefined();
    expect(readPluginConfig(defaultParcelTransformer)).toBeDefined();
    const parcelrc = plugin.parcelrc(root);
    expect(parcelrc.extends).toBe("@parcel/config-default");
    expect(parcelrc.resolvers[0]).toMatch(/^\.\.?\/.*resolver\.cjs$/u);
    expect(parcelrc.transformers[PARCEL_SOURCE_GLOB][0]).toMatch(/^\.\.?\/.*transformer\.cjs$/u);
    expect(() => i18nWorks({ locales: ["en", "de"] } as never)).toThrow(/no longer takes options/u);
  });

  it("builds relative .parcelrc paths for nested plugin locations", () => {
    const nested = createParcelrc(
      root,
      path.join(root, "node_modules/@i18n-works/bundler-parcel/dist/resolver.cjs"),
      path.join(root, "node_modules/@i18n-works/bundler-parcel/dist/transformer.cjs"),
    );
    expect(nested.resolvers).toStrictEqual(["./node_modules/@i18n-works/bundler-parcel/dist/resolver.cjs", "..."]);
    expect(nested.transformers[PARCEL_SOURCE_GLOB]).toStrictEqual([
      "./node_modules/@i18n-works/bundler-parcel/dist/transformer.cjs",
      "...",
    ]);
  });
});

const DIR_SYMLINK_TYPE = process.platform === "win32" ? "junction" : "dir";

async function installFakeRuntime(root: string): Promise<void> {
  const dir = path.join(root, "node_modules", "@i18n-works", "runtime");
  await mkdir(dir, { recursive: true });
  await writeFile(
    path.join(dir, "package.json"),
    JSON.stringify({ main: "./index.js", name: "@i18n-works/runtime", version: "1.0.0" }),
  );
  await writeFile(path.join(dir, "index.js"), RUNTIME_STUB);
}

describe("parcel plugin resolver", () => {
  let root: string;

  beforeEach(async () => {
    root = await createParcelProject();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    await rm(root, { force: true, recursive: true });
  });

  it("resolves virtual:i18n-works and @i18n-works/runtime with relative catalogue paths and watch invalidations", async () => {
    await installFakeRuntime(root);
    const resolver = readPluginConfig(createParcelResolver()) as ResolverConfigShape;
    const logger = createLogger();

    await expect(
      resolver.resolve({ logger, options: { projectRoot: root }, specifier: "./local.js" }),
    ).resolves.toBeNull();
    const runtimeResolved = await resolver.resolve({
      logger,
      options: { projectRoot: root },
      specifier: "@i18n-works/runtime",
    });
    expect(runtimeResolved?.filePath).toMatch(/runtime/u);
    const resolved = await resolver.resolve({
      logger,
      options: { projectRoot: root },
      specifier: "virtual:i18n-works",
    });
    expect(resolved?.filePath).toBe(path.join(root, VIRTUAL_RUNTIME_FILE));
    expect(resolved?.code).toContain('import("./.i18n-works/locales/de.json")');
    expect(resolved?.invalidateOnEnvChange).toStrictEqual(["I18N_WORKS_LOCALE"]);
    expect(resolved?.invalidateOnFileChange).toContain(path.join(root, ".i18n-works", "locales", "de.json"));
    expect(resolved?.invalidateOnFileChange).toContain(path.join(root, "i18n-works.config.js"));
  });
});

describe("parcel plugin resolver errors", () => {
  let root: string;

  beforeEach(async () => {
    root = await createParcelProject();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    await rm(root, { force: true, recursive: true });
  });

  it("fails cleanly when i18n-works.config.js is missing or an invalid locale is selected", async () => {
    const resolver = readPluginConfig(createParcelResolver()) as ResolverConfigShape;
    const logger = createLogger();

    await rm(path.join(root, "i18n-works.config.js"));
    await expect(
      resolver.resolve({ logger, options: { projectRoot: root }, specifier: "virtual:i18n-works" }),
    ).rejects.toThrow(/i18n-works\.config\.js was not found/u);

    await writeFile(path.join(root, "i18n-works.config.js"), CONFIG);
    vi.stubEnv("I18N_WORKS_LOCALE", "ja");
    await expect(
      resolver.resolve({ logger, options: { projectRoot: root }, specifier: "virtual:i18n-works" }),
    ).rejects.toThrow(/locale "ja" is not one of the configured locales/u);
  });
});

describe("parcel plugin transformer", () => {
  let root: string;

  beforeEach(async () => {
    root = await createParcelProject();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("transforms source files, emits chained source maps, and registers invalidations", async () => {
    const transformer = readPluginConfig(createParcelTransformer()) as TransformerConfigShape;
    const existingMap = new SourceMap(root);
    existingMap.addEmptyMap("src/app.js", ENTRY, 0);
    const result = await runAssetTransform(transformer, root, true, existingMap);

    expect(result.code).toContain('console.log("Save")');
    expect(result.map).toBeInstanceOf(SourceMap);
    expect(result.envInvalidations).toStrictEqual(["I18N_WORKS_LOCALE"]);
    expect(result.fileInvalidations).toContain(path.join(root, ".i18n-works", "locales", "de.json"));
  });

  it("reloads options when config files change across builds", async () => {
    const loadOptions = vi.fn<() => typeof OPTIONS>(() => OPTIONS);
    const transformer = readPluginConfig(createParcelTransformer(loadOptions)) as TransformerConfigShape;

    await expect(runAssetTransform(transformer, root, false)).resolves.toHaveProperty(
      "code",
      expect.stringContaining('console.log("Save")'),
    );
    await runAssetTransform(transformer, root, false);
    expect(loadOptions).toHaveBeenCalledTimes(1);

    await writeFile(
      path.join(root, "i18n-works.config.js"),
      `export default { locales: ["en", "de", "fr"], sourceLocale: "en", failOnMissingProvider: false };\n`,
    );
    await runAssetTransform(transformer, root, false);
    expect(loadOptions).toHaveBeenCalledTimes(2);
  });
});

describe("parcel plugin transformer edge cases", () => {
  let root: string;

  beforeEach(async () => {
    root = await createParcelProject();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("leaves plain files unchanged and reports missing-provider errors through the logger", async () => {
    const strictTransformer = readPluginConfig(
      createParcelTransformer(() => ({ failOnMissingProvider: true, locales: ["en", "de"], sourceLocale: "en" })),
    ) as TransformerConfigShape;
    await expect(runAssetTransform(strictTransformer, root, false)).rejects.toThrow(/provider/u);

    const transformer = readPluginConfig(createParcelTransformer()) as TransformerConfigShape;
    const setCode = vi.fn<(code: string) => void>();
    await transformer.transform({
      asset: {
        env: {},
        filePath: path.join(root, "src", "plain.js"),
        getCode: () => Promise.resolve("export const ok = 1;\n"),
        getMap: () => Promise.resolve(null),
        invalidateOnEnvChange: vi.fn<(key: string) => void>(),
        invalidateOnFileChange: vi.fn<(file: string) => void>(),
        setCode,
        setMap: vi.fn<(map: SourceMap) => void>(),
      },
      logger: createLogger(),
      options: { projectRoot: root },
    });
    expect(setCode).not.toHaveBeenCalled();
  });
});

async function linkRootNodeModules(root: string): Promise<void> {
  await symlink(
    fileURLToPath(new URL("../node_modules", import.meta.url)),
    path.join(root, "node_modules"),
    DIR_SYMLINK_TYPE,
  );
}

describe("parcel plugin end-to-end build", () => {
  let root: string;

  beforeEach(async () => {
    root = await createParcelProject();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("bundles a real Parcel 2 project in both build and runtime delivery modes", async () => {
    await linkRootNodeModules(root);
    const { resolverPath, transformerPath } = await buildParcelPlugins(root);
    await writeFile(path.join(root, "runtime-stub.js"), RUNTIME_STUB);
    await writeFile(path.join(root, ".parcelrc"), JSON.stringify(createParcelrc(root, resolverPath, transformerPath)));
    await writeFile(
      path.join(root, "package.json"),
      JSON.stringify({
        alias: { "@i18n-works/runtime": "./runtime-stub.js" },
        name: "parcel-e2e",
        private: true,
        type: "module",
      }),
    );
    const builtOutput = await runParcelBuild(
      root,
      path.join(root, "dist-build"),
      path.join(root, ".parcel-cache"),
      true,
    );
    expect(builtOutput).toContain("Save");
    await seedGermanTranslation(root);
    await writeFile(path.join(root, "src", "app.js"), RUNTIME_ENTRY);
    await writeFile(path.join(root, "i18n-works.config.js"), RUNTIME_CONFIG);
    const runtimeOutput = await runParcelBuild(
      root,
      path.join(root, "dist-runtime"),
      path.join(root, ".parcel-cache-rt"),
      false,
    );
    expect(runtimeOutput).toContain("Speichern");
  }, 30_000);
});
