import { createRequire } from "node:module";
import path from "node:path";

import { FORMAT_MODULE, RUNTIME_MODULE } from "@i18n-works/compiler";
import type { SourceAdapter } from "@i18n-works/compiler";
import { createBundlerRunner, loadNativeConfig, RUNTIME_MODULE_ID } from "@i18n-works/unplugin";
import type { BundlerRunner, OptionsLoader, Reporter } from "@i18n-works/unplugin";
import { Resolver, Transformer } from "@parcel/plugin";
import SourceMap from "@parcel/source-map";

/** Glob covering JavaScript and TypeScript source files transformed by the Parcel 2 plugin. */
export const PARCEL_SOURCE_GLOB = "*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}";
/** Synthetic filename inside the project root assigned to the `virtual:i18n-works` module. */
export const VIRTUAL_RUNTIME_FILE = "virtual-i18n-works.js";
/** Environment variable that selects the active build locale and must invalidate Parcel's cache when changed. */
const LOCALE_ENV_KEY = "I18N_WORKS_LOCALE";

export interface ParcelrcConfig {
  extends: string;
  resolvers: string[];
  transformers: Record<string, string[]>;
}

/** Opaque Parcel 2 plugin instance carrying the `Symbol.for("parcel-plugin-config")` descriptor. */
export type ParcelPluginInstance = object;

type SourceMapConstructor = typeof SourceMap;

function resolveSourceMapConstructor(): SourceMapConstructor {
  return typeof SourceMap === "function"
    ? SourceMap
    : (SourceMap as unknown as { default: SourceMapConstructor }).default;
}

interface ParcelLoggerLike {
  info(diagnostic: { message: string }): void;
  warn(diagnostic: { message: string }): void;
}

interface ParcelResolveResult {
  code?: string;
  filePath: string;
  invalidateOnEnvChange?: string[];
  invalidateOnFileChange?: string[];
}

/**
 * Resolves `@i18n-works/runtime` from the plugin's own package first (tsdown shims `import.meta.url` in CJS), then
 * `projectRoot`.
 */
export function resolveRuntimePackage(projectRoot: string, packageAnchor?: string): string | undefined {
  const anchors = [packageAnchor ?? import.meta.url, path.join(projectRoot, "package.json")];
  for (const anchor of anchors) {
    if (!anchor) continue;
    try {
      return createRequire(anchor).resolve(FORMAT_MODULE);
    } catch {
      // Try the next resolution anchor.
    }
  }
  return undefined;
}

function parcelReporter(logger: ParcelLoggerLike): Reporter {
  return {
    error: (message: string): never => {
      throw new Error(message);
    },
    info: (message: string): void => {
      logger.info({ message });
    },
    warn: (message: string): void => {
      logger.warn({ message });
    },
  };
}

function toRelativePluginPath(projectRoot: string, pluginFile: string): string {
  const relative = path.relative(projectRoot, pluginFile).replaceAll("\\", "/");
  return relative.startsWith("./") || relative.startsWith("../") ? relative : `./${relative}`;
}

/**
 * Builds a Parcel 2 `.parcelrc` configuration object whose resolver and transformer entries use relative paths from
 * `projectRoot`, as Parcel 2 requires for local or subpath plugins.
 */
export function createParcelrc(projectRoot: string, resolverFile: string, transformerFile: string): ParcelrcConfig {
  const resolvedRoot = path.resolve(projectRoot);
  return {
    extends: "@parcel/config-default",
    resolvers: [toRelativePluginPath(resolvedRoot, resolverFile), "..."],
    transformers: {
      [PARCEL_SOURCE_GLOB]: [toRelativePluginPath(resolvedRoot, transformerFile), "..."],
    },
  };
}

/**
 * Creates a Parcel 2 `Resolver` that intercepts `virtual:i18n-works`, syncs the project catalogues, and returns the
 * generated runtime module along with file and environment invalidations.
 */
export function createParcelResolver(
  loadOptions: OptionsLoader = loadNativeConfig,
  adapters: readonly SourceAdapter[] = [],
  sharedRunner?: BundlerRunner,
): ParcelPluginInstance {
  const runner = sharedRunner ?? createBundlerRunner(loadOptions, adapters);
  return new Resolver({
    async resolve({ logger, options, specifier }): Promise<null | ParcelResolveResult> {
      if (specifier === FORMAT_MODULE) {
        const filePath = resolveRuntimePackage(options.projectRoot);
        return filePath === undefined ? null : { filePath };
      }
      if (specifier !== RUNTIME_MODULE && specifier !== RUNTIME_MODULE_ID) return null;
      const session = await runner.ensureSynced(options.projectRoot, {
        report: parcelReporter(logger),
        sourcemap: false,
      });
      const code = runner.loadRuntimeCode(session, { relativeTo: options.projectRoot });
      return {
        code,
        filePath: path.join(options.projectRoot, VIRTUAL_RUNTIME_FILE),
        invalidateOnEnvChange: [LOCALE_ENV_KEY],
        invalidateOnFileChange: runner.watchedFiles(session),
      };
    },
  });
}

function buildParcelSourceMap(projectRoot: string, rawMap: unknown): SourceMap {
  const SourceMapCtor = resolveSourceMapConstructor();
  const map = new SourceMapCtor(projectRoot);
  const vlq = rawMap as {
    mappings: string;
    names: string[];
    sources: string[];
    sourcesContent?: (null | string)[];
    version?: number;
  };
  map.addVLQMap({
    ...vlq,
    sources: vlq.sources.map((source) => path.relative(projectRoot, source).replaceAll("\\", "/")),
  });
  return map;
}

/**
 * Creates a Parcel 2 `Transformer` that indexes and rewrites `t()` / `tt()` / `tauto()` calls before Parcel's default
 * JavaScript transformer runs, preserving source maps and invalidating on config, catalogue, and locale changes.
 */
export function createParcelTransformer(
  loadOptions: OptionsLoader = loadNativeConfig,
  adapters: readonly SourceAdapter[] = [],
  sharedRunner?: BundlerRunner,
): ParcelPluginInstance {
  const runner = sharedRunner ?? createBundlerRunner(loadOptions, adapters);
  return new Transformer({
    async transform({ asset, logger, options }): Promise<(typeof asset)[]> {
      const sourcemap = Boolean(asset.env.sourceMap);
      const session = await runner.ensureSynced(options.projectRoot, {
        report: parcelReporter(logger),
        sourcemap,
      });
      asset.invalidateOnEnvChange(LOCALE_ENV_KEY);
      for (const file of runner.watchedFiles(session)) asset.invalidateOnFileChange(file);
      const code = await asset.getCode();
      const result = await runner.transform(session, code, asset.filePath, (message) => {
        logger.warn({ message });
      });
      if (result !== null) {
        asset.setCode(result.code);
        if (sourcemap && result.map !== null) {
          const map = buildParcelSourceMap(options.projectRoot, result.map);
          const existing = await asset.getMap();
          if (existing !== null && existing !== undefined) map.extends(existing.toBuffer());
          asset.setMap(map);
        }
      }
      return [asset];
    },
  });
}
