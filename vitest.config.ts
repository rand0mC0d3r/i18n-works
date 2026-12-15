import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // The generated runtime module imports the package's own `./runtime` subpath. Point it at the source so tests that
    // Load generated modules from temporary directories can resolve it.
    alias: [
      {
        find: /^i18n-works\/runtime$/u,
        replacement: fileURLToPath(new URL("./packages/runtime/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/core$/u,
        replacement: fileURLToPath(new URL("./packages/core/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/core\/runtime$/u,
        replacement: fileURLToPath(new URL("./packages/core/src/runtime/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/runtime$/u,
        replacement: fileURLToPath(new URL("./packages/runtime/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/compiler$/u,
        replacement: fileURLToPath(new URL("./packages/compiler/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/providers$/u,
        replacement: fileURLToPath(new URL("./packages/providers/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/cli$/u,
        replacement: fileURLToPath(new URL("./packages/cli/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/framework-svelte$/u,
        replacement: fileURLToPath(new URL("./packages/framework-svelte/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/framework-vue$/u,
        replacement: fileURLToPath(new URL("./packages/framework-vue/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/framework-astro$/u,
        replacement: fileURLToPath(new URL("./packages/framework-astro/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/framework-analog$/u,
        replacement: fileURLToPath(new URL("./packages/framework-analog/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/framework-next$/u,
        replacement: fileURLToPath(new URL("./packages/framework-next/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/unplugin$/u,
        replacement: fileURLToPath(new URL("./packages/unplugin/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/bundler-vite$/u,
        replacement: fileURLToPath(new URL("./packages/bundler-vite/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/bundler-bun$/u,
        replacement: fileURLToPath(new URL("./packages/bundler-bun/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/bundler-esbuild$/u,
        replacement: fileURLToPath(new URL("./packages/bundler-esbuild/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/bundler-rollup$/u,
        replacement: fileURLToPath(new URL("./packages/bundler-rollup/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/bundler-webpack$/u,
        replacement: fileURLToPath(new URL("./packages/bundler-webpack/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/bundler-rspack$/u,
        replacement: fileURLToPath(new URL("./packages/bundler-rspack/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/bundler-parcel$/u,
        replacement: fileURLToPath(new URL("./packages/bundler-parcel/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/bundler-parcel\/resolver$/u,
        replacement: fileURLToPath(new URL("./packages/bundler-parcel/src/resolver.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/bundler-parcel\/transformer$/u,
        replacement: fileURLToPath(new URL("./packages/bundler-parcel/src/transformer.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/bundler-turbopack$/u,
        replacement: fileURLToPath(new URL("./packages/bundler-turbopack/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/bundler-turbopack\/loader$/u,
        replacement: fileURLToPath(new URL("./packages/bundler-turbopack/src/loader.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/bundler-turbopack\/runtime-loader$/u,
        replacement: fileURLToPath(new URL("./packages/bundler-turbopack/src/runtime-loader.ts", import.meta.url)),
      },
    ],
  },
  test: {
    globals: true,
  },
});
