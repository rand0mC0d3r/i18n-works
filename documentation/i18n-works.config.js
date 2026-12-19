import { hosted, HostedService } from "i18n-works";
import { loadEnv } from "vite";

export default ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    locales: ["en", "fr", "de", "nl", "pl", "cz"],
    sourceLocale: "en",
    delivery: "runtime",
    costs: true,
    provider: {
      openai: hosted(HostedService.OpenAI, env.OPENAI_API_KEY),
    },
  };
};
