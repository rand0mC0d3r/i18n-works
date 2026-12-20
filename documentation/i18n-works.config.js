import { hosted, HostedService } from "i18n-works";
import { loadEnv } from "vite";

import { LOCALES, SOURCE_LOCALE } from "./src/lib/i18n-locales.mjs";

export default ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    locales: LOCALES,
    sourceLocale: SOURCE_LOCALE,
    delivery: "build",
    locale: env.I18N_WORKS_LOCALE || process.env.I18N_WORKS_LOCALE || undefined,
    directory: env.I18N_WORKS_DIRECTORY || ".i18n-works",
    costs: true,
    provider:
      env.DOCS_SKIP_AI_TRANSLATION === "1"
        ? undefined
        : {
            openai: hosted(HostedService.OpenAI, env.OPENAI_API_KEY),
          },
  };
};
