import { visualizer } from "rollup-plugin-visualizer";
import type { VisualizerPlugin } from "rollup-plugin-visualizer";
import { defineConfig } from "tsdown";

function analyzerPlugins(): VisualizerPlugin[] {
  return process.env.ANALYZE !== undefined && process.env.ANALYZE !== ""
    ? [
        visualizer({
          filename: "bundle-stats.html",
          gzipSize: true,
          open: true,
          template: "treemap",
        }),
      ]
    : [];
}

export default defineConfig({
  clean: true,
  dts: true,
  entry: ["src/index.ts", "src/runtime/index.ts", "src/cli/index.ts", "src/cli/bin.ts"],
  failOnWarn: true,
  fixedExtension: false,
  format: "esm",
  minify: true,
  plugins: analyzerPlugins(),
  suppressWarnings: [/TypeScript Go is experimental/u],
  target: "node22.18",
  treeshake: true,
  unbundle: false,
});
