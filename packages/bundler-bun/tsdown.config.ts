import { visualizer } from "rollup-plugin-visualizer";
import type { VisualizerPlugin } from "rollup-plugin-visualizer";
import { defineConfig } from "tsdown";

function analyzerPlugins(): VisualizerPlugin[] {
  return process.env["ANALYZE"] !== undefined && process.env["ANALYZE"] !== ""
    ? [visualizer({ filename: "dist/bundle-stats.html", gzipSize: true, template: "treemap" })]
    : [];
}

export default defineConfig({
  clean: true,
  deps: { neverBundle: ["bun"] },
  dts: true,
  entry: ["src/index.ts"],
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
