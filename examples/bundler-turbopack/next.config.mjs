import { fileURLToPath } from "node:url";

import { withTurbopack } from "@i18n-works/bundler-turbopack";

export default {
  reactStrictMode: true,
  turbopack: withTurbopack({
    // Point at the monorepo root so symlinked workspace packages resolve inside Turbopack's root.
    root: fileURLToPath(new URL("../..", import.meta.url)),
  }),
};
