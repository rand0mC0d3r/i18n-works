import { defineConfig } from "tsdown";

export default defineConfig({
  clean: true,
  deps: { neverBundle: ["bun"] },
  dts: true,
  entry: [
    "index.ts",
    "runtime.ts",
    "cli.ts",
    "cli/bin.ts",
    "vite.ts",
    "esbuild.ts",
    "rollup.ts",
    "webpack.ts",
    "rspack.ts",
    "bun.ts",
  ],
  failOnWarn: true,
  fixedExtension: false,
  format: "esm",
  minify: true,
  suppressWarnings: [/TypeScript Go is experimental/u],
  target: "node22.18",
  treeshake: true,
  unbundle: false,
});
