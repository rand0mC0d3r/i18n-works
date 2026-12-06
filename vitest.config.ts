import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // The generated runtime module imports the package's own `./runtime` subpath. Point it at the source so tests that
    // Load generated modules from temporary directories can resolve it.
    alias: [
      {
        find: /^i18n-works\/runtime$/u,
        replacement: fileURLToPath(new URL("./src/runtime/index.ts", import.meta.url)),
      },
    ],
  },
  test: {
    globals: true,
  },
});
