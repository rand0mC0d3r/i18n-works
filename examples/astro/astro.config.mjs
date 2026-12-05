import { defineConfig } from "astro/config";
import i18nWorks from "i18n-works";

export default defineConfig({
  output: "static",
  vite: {
    plugins: [i18nWorks()],
  },
});
