import { fileURLToPath } from "node:url";

import i18nWorks from "@i18n-works/bundler-webpack";

export default {
  // The workspace packages keep their src/ folders beside dist/, and webpack's built-in TypeScript resolution would
  // pick that source for the runtime. Published packages ship only dist/, so this only matters inside the monorepo.
  experiments: { typescript: false },
  mode: "production",
  entry: "./src/main.js",
  output: {
    clean: true,
    filename: "main.js",
    path: fileURLToPath(new URL("./dist", import.meta.url)),
  },
  plugins: [i18nWorks()],
};
