import { local, LocalService } from "i18n-works";

// Set OLLAMA_MODEL to translate through a local Ollama server. Without it the builds keep the source text.
export default {
  locales: ["en", "de"],
  sourceLocale: "en",
  delivery: "runtime",
  failOnMissingProvider: false,
  provider: local(LocalService.Ollama, process.env.OLLAMA_MODEL, process.env.OLLAMA_BASE_URL),
};
