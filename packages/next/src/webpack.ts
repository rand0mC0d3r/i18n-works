import { fileURLToPath } from "node:url";

import { loadNativeConfig, resolveInstalledPackage, resolvePackageEntry } from "@i18n-works/build";
import { createI18nWorksUnplugin } from "@i18n-works/unplugin";

export interface NextWebpackConfig {
  [key: string]: unknown;
  module?: {
    [key: string]: unknown;
    rules?: unknown[];
  };
  plugins?: unknown[];
  resolve?: {
    [key: string]: unknown;
    alias?: Record<string, string>;
  };
}

export interface NextWebpackContext {
  buildId: string;
  dev: boolean;
  isServer: boolean;
  nextRuntime?: string;
  webpack: unknown;
}

export interface NextConfig {
  [key: string]: unknown;
  webpack?: (config: NextWebpackConfig, context: NextWebpackContext) => NextWebpackConfig;
}

/**
 * Adds i18n-works to a Next.js webpack configuration while preserving an existing webpack hook.
 *
 * Next.js Turbopack does not execute webpack plugins. Use `i18nWorks` or `withTurbopack` from
 * `@i18n-works/next/turbopack` for Turbopack builds, or build with `next build --webpack` (and run the dev server with
 * `next dev --webpack`) when using this adapter.
 */
export function withI18nWorks(nextConfig: NextConfig = {}): NextConfig {
  const previousWebpack = nextConfig.webpack;

  return {
    ...nextConfig,
    webpack(config, context): NextWebpackConfig {
      const resolved = previousWebpack?.(config, context) ?? config;
      const loader = fileURLToPath(new URL("./next-loader.js", import.meta.url));
      resolved.module = {
        ...resolved.module,
        rules: [
          ...(resolved.module?.rules ?? []),
          {
            enforce: "pre",
            test: /\.[cm]?[jt]sx?$/u,
            use: [{ loader }],
          },
        ],
      };
      const runtime = resolveInstalledPackage() ?? resolvePackageEntry();
      resolved.resolve = {
        ...resolved.resolve,
        alias: {
          ...resolved.resolve?.alias,
          "@i18n-works/runtime": runtime,
        },
      };
      const webpackPlugin = createI18nWorksUnplugin(loadNativeConfig, [], { onlyIndexed: true }).webpack();
      resolved.plugins = [...(resolved.plugins ?? []), webpackPlugin];
      return resolved;
    },
  };
}

export default withI18nWorks;
