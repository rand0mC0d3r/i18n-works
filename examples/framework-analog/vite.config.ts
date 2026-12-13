import analog from "@analogjs/platform";
import angular from "@analogjs/vite-plugin-angular";
import i18nWorks from "@i18n-works/framework-analog";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    target: ["es2022"],
  },
  plugins: [
    analog({
      prerender: { routes: [] },
      ssr: false,
    }),
    angular(),
    i18nWorks(),
  ],
  resolve: {
    mainFields: ["module"],
  },
});
