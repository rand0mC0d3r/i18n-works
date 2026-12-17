import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import i18nWorks from "i18n-works/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks(), tailwindcss(), reactRouter()],
  resolve: {
    tsconfigPaths: true,
  },
});
