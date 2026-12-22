import { hosted, HostedService } from "i18n-works";
import { loadEnv } from "vite";

import { LOCALES, SOURCE_LOCALE } from "./src/lib/i18n-locales.mjs";

export default ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const locale = process.env.I18N_WORKS_LOCALE || env.I18N_WORKS_LOCALE || undefined;
  const directory = process.env.I18N_WORKS_DIRECTORY || env.I18N_WORKS_DIRECTORY || ".i18n-works";
  return {
    // Astro starts a Vite server while it syncs content during `astro build`. Keep the locale set to the source and
    // requested build locale so that this preliminary serve sync cannot translate every documentation language.
    locales: locale ? [...new Set([SOURCE_LOCALE, locale])] : LOCALES,
    sourceLocale: SOURCE_LOCALE,
    delivery: "build",
    locale,
    directory,
    costs: true,
    provider:
      env.DOCS_SKIP_AI_TRANSLATION === "1"
        ? undefined
        : {
            openai: hosted(HostedService.OpenAI, env.OPENAI_API_KEY),
          },
  };
};
