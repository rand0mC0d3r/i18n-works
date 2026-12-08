import { fileURLToPath } from "node:url";

import i18nWorks from "@i18n-works/bundler-rspack";

export default {
  mode: "production",
  entry: "./src/main.js",
  output: {
    clean: true,
    filename: "main.js",
    path: fileURLToPath(new URL("./dist", import.meta.url)),
  },
  plugins: [i18nWorks()],
};
