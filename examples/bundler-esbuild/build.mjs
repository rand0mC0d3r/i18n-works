import * as esbuild from "esbuild";
import i18nWorks from "i18n-works/esbuild";

await esbuild.build({
  entryPoints: ["src/main.js"],
  bundle: true,
  outfile: "dist/main.js",
  format: "esm",
  minify: true,
  plugins: [i18nWorks()],
});
