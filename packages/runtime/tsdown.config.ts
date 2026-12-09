import { defineConfig } from "tsdown";

export default defineConfig({
  clean: true,
  dts: true,
  entry: ["src/index.ts"],
  failOnWarn: true,
  fixedExtension: false,
  format: "esm",
  minify: true,
  suppressWarnings: [/TypeScript Go is experimental/u],
  target: "es2022",
  treeshake: true,
  unbundle: false,
});
