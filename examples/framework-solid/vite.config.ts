import { fileURLToPath } from "node:url";

import i18nWorks from "i18n-works/vite";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig(() => {
  const runtime = process.env.I18N_DELIVERY === "runtime";
  return {
    plugins: [i18nWorks(), solid()],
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
