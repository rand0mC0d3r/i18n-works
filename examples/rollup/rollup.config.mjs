import i18nWorks from "@i18n-works/bundler-rollup";
import resolve from "@rollup/plugin-node-resolve";

export default {
  input: "src/main.js",
  output: { file: "dist/main.js", format: "es", inlineDynamicImports: true },
  plugins: [i18nWorks(), resolve()],
};
