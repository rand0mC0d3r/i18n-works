import react from "@vitejs/plugin-react";
import i18nWorks from "i18n-works/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks(), react()],
});
