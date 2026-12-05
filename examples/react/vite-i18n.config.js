import { fileURLToPath } from "node:url";

import { hostedFromEnv, HostedService } from "i18n-works";
import { loadEnv } from "vite";

export default ({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL(".", import.meta.url)), "");

  return {
    locales: ["en", "de"],
    sourceLocale: "en",
    delivery: "runtime",
    failOnMissingProvider: true,
    debug: true,
    costs: true,
    provider: {
      anthropic: hostedFromEnv(HostedService.Anthropic, { apiKey: env.ANTHROPIC_API_KEY, model: env.ANTHROPIC_MODEL }),
      openai: hostedFromEnv(HostedService.OpenAI, { apiKey: env.OPENAI_API_KEY, model: env.OPENAI_MODEL }),
    },
  };
};
