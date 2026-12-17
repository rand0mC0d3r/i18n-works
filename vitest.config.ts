import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Point workspace package specifiers at their TypeScript sources during Vitest runs.
    alias: [
      {
        find: /^i18n-works$/u,
        replacement: fileURLToPath(new URL("./packages/i18n-works/src/index.ts", import.meta.url)),
      },
      {
        find: /^i18n-works\/bun$/u,
        replacement: fileURLToPath(new URL("./packages/i18n-works/src/bun.ts", import.meta.url)),
      },
      {
        find: /^i18n-works\/cli$/u,
        replacement: fileURLToPath(new URL("./packages/i18n-works/src/cli.ts", import.meta.url)),
      },
      {
        find: /^i18n-works\/compiler$/u,
        replacement: fileURLToPath(new URL("./packages/i18n-works/src/compiler.ts", import.meta.url)),
      },
      {
        find: /^i18n-works\/esbuild$/u,
        replacement: fileURLToPath(new URL("./packages/i18n-works/src/esbuild.ts", import.meta.url)),
      },
      {
        find: /^i18n-works\/rollup$/u,
        replacement: fileURLToPath(new URL("./packages/i18n-works/src/rollup.ts", import.meta.url)),
      },
      {
        find: /^i18n-works\/rspack$/u,
        replacement: fileURLToPath(new URL("./packages/i18n-works/src/rspack.ts", import.meta.url)),
      },
      {
        find: /^i18n-works\/runtime$/u,
        replacement: fileURLToPath(new URL("./packages/i18n-works/src/runtime.ts", import.meta.url)),
      },
      {
        find: /^i18n-works\/vite$/u,
        replacement: fileURLToPath(new URL("./packages/i18n-works/src/vite.ts", import.meta.url)),
      },
      {
        find: /^i18n-works\/webpack$/u,
        replacement: fileURLToPath(new URL("./packages/i18n-works/src/webpack.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/core$/u,
        replacement: fileURLToPath(new URL("./packages/core/src/index.ts", import.meta.url)),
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
        find: /^@i18n-works\/svelte$/u,
        replacement: fileURLToPath(new URL("./packages/svelte/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/vue$/u,
        replacement: fileURLToPath(new URL("./packages/vue/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/astro$/u,
        replacement: fileURLToPath(new URL("./packages/astro/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/analog$/u,
        replacement: fileURLToPath(new URL("./packages/analog/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/build$/u,
        replacement: fileURLToPath(new URL("./packages/build/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/unplugin$/u,
        replacement: fileURLToPath(new URL("./packages/unplugin/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/parcel$/u,
        replacement: fileURLToPath(new URL("./packages/parcel/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/parcel\/resolver$/u,
        replacement: fileURLToPath(new URL("./packages/parcel/src/resolver.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/parcel\/transformer$/u,
        replacement: fileURLToPath(new URL("./packages/parcel/src/transformer.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/next$/u,
        replacement: fileURLToPath(new URL("./packages/next/src/index.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/next\/loader$/u,
        replacement: fileURLToPath(new URL("./packages/next/src/loader.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/next\/runtime$/u,
        replacement: fileURLToPath(new URL("./packages/next/src/runtime.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/next\/runtime-loader$/u,
        replacement: fileURLToPath(new URL("./packages/next/src/runtime-loader.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/next\/turbopack$/u,
        replacement: fileURLToPath(new URL("./packages/next/src/turbopack.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/next\/virtual-runtime$/u,
        replacement: fileURLToPath(new URL("./packages/next/src/virtual-runtime.ts", import.meta.url)),
      },
      {
        find: /^@i18n-works\/next\/webpack$/u,
        replacement: fileURLToPath(new URL("./packages/next/src/webpack.ts", import.meta.url)),
      },
    ],
  },
  test: {
    globals: true,
  },
});
