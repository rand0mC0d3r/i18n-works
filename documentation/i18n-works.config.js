import { hosted, HostedService } from "i18n-works";
import { loadEnv } from "vite";

export default ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    locales: ["en", "fr"],
    sourceLocale: "en",
    delivery: "runtime",
    provider: {
      openai: hosted(HostedService.OpenAI, env.OPENAI_API_KEY),
    },
  };
};
