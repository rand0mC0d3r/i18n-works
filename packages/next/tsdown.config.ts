import { visualizer } from "rollup-plugin-visualizer";
import type { VisualizerPlugin } from "rollup-plugin-visualizer";
import { defineConfig } from "tsdown";

function analyzerPlugins(): VisualizerPlugin[] {
  return process.env["ANALYZE"] !== undefined && process.env["ANALYZE"] !== ""
    ? [visualizer({ filename: "dist/bundle-stats.html", gzipSize: true, template: "treemap" })]
    : [];
}

export default defineConfig([
  {
    clean: true,
    dts: true,
    entry: [
      "src/index.ts",
      "src/webpack.ts",
      "src/turbopack.ts",
      "src/next-loader.ts",
      "src/runtime.ts",
      "src/virtual-runtime.ts",
    ],
    failOnWarn: true,
    fixedExtension: false,
    format: "esm",
    minify: true,
    plugins: analyzerPlugins(),
    suppressWarnings: [/TypeScript Go is experimental/u],
    target: "node22.18",
    treeshake: true,
    unbundle: false,
  },
  {
    clean: false,
    deps: { neverBundle: ["./index.js"] },
    dts: true,
    entry: ["src/loader.ts", "src/runtime-loader.ts"],
    failOnWarn: true,
    fixedExtension: true,
    format: "cjs",
    minify: true,
    suppressWarnings: [/TypeScript Go is experimental/u, /We recommend using the ESM format instead of CommonJS/u],
    target: "node22.18",
    treeshake: true,
    unbundle: false,
  },
]);
