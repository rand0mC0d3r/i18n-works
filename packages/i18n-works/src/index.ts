export { defineConfig, locales, PartialTranslationError } from "@i18n-works/core";
export type {
  CallCost,
  Catalog,
  ExtractedMessage,
  I18nWorksOptions,
  NamedProviders,
  ProviderConfig,
  Registry,
  RegistryEntry,
  ResolvedMessage,
  TranslateInput,
  TranslationProvider,
  TranslationRequest,
  UsageReport,
} from "@i18n-works/core";
export {
  AnthropicProvider,
  FallbackProvider,
  GeminiProvider,
  hosted,
  hostedFromEnv,
  HostedService,
  local,
  localFromEnv,
  LocalService,
  OpenAICompatibleProvider,
  resolveProvider,
} from "@i18n-works/providers";
export type { AnthropicOptions, GeminiOptions, OpenAICompatibleOptions } from "@i18n-works/providers";
