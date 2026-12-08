import i18nWorks from "@i18n-works/bundler-esbuild";
import * as esbuild from "esbuild";

await esbuild.build({
  entryPoints: ["src/main.js"],
  bundle: true,
  outfile: "dist/main.js",
  format: "esm",
  minify: true,
  plugins: [i18nWorks()],
});
