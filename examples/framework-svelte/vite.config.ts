import { fileURLToPath } from "node:url";

import { svelte } from "@sveltejs/vite-plugin-svelte";
import i18nWorks from "i18n-works/vite";
import { defineConfig } from "vite";

export default defineConfig(() => {
  const runtime = process.env.I18N_DELIVERY === "runtime";
  return {
    plugins: [i18nWorks(), svelte()],
    build: {
      rollupOptions: {
        input: {
          main: fileURLToPath(new URL("index.html", import.meta.url)),
          ...(runtime ? { runtime: fileURLToPath(new URL("runtime.html", import.meta.url)) } : {}),
        },
      },
    },
  };
});
