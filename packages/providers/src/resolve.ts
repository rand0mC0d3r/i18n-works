import { pluginError } from "@i18n-works/core";
import type { ProviderConfig, TranslationProvider } from "@i18n-works/core";

import { FallbackProvider } from "./fallback.js";
import type { NamedProvider } from "./fallback.js";

/** Type guard: true when the value is an object exposing a `translate` method. */
const isProvider = (value: unknown): value is TranslationProvider =>
  typeof value === "object" && value !== null && typeof (value as TranslationProvider).translate === "function";

/**
 * Normalizes the `provider` option to one provider. Returns undefined when no provider is configured.
 *
 * A single provider (or a bare provider object) is returned as is. A named map is validated, ordered so that `primary`
 * comes first, and wrapped in a {@link FallbackProvider} when it holds more than one entry.
 *
 * @param onFallback Receives the messages that {@link FallbackProvider} logs when work moves to the next provider.
 * @throws If an entry is not a provider, or `primary` names a provider that is not configured.
 */
export function resolveProvider(
  config: ProviderConfig | undefined,
  onFallback?: (message: string) => void,
): TranslationProvider | undefined {
  if (config === undefined) return undefined;
  if (isProvider(config)) return config;

  const { primary, ...entries } = config;
  const named: NamedProvider[] = [];
  for (const [name, value] of Object.entries(entries)) {
    if (value === undefined) continue;
    if (!isProvider(value))
      throw pluginError(
        `provider "${name}" must be an object with a translate(input) method. Use hosted(), local(), or a provider class exported by i18n-works.`,
      );
    named.push({ name, provider: value });
  }
  if (primary !== undefined) {
    const index = named.findIndex((entry) => entry.name === primary);
    if (index < 0)
      throw pluginError(
        `primary provider "${primary}" is not configured. Add it under provider in i18n-works.config.js, or change primary to one of: ${named.map((entry) => entry.name).join(", ") || "none"}.`,
      );
    named.unshift(...named.splice(index, 1));
  }

  if (named.length === 0) return undefined;
  if (named.length === 1) return named[0].provider;
  return new FallbackProvider(named, onFallback);
}
