import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import i18nWorks from "i18n-works/vite";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [i18nWorks(), nitro({ rollupConfig: { external: [/^@sentry\//] } }), tanstackStart(), viteReact()],
});

export default config;
