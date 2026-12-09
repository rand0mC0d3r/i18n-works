import { isPartialTranslationError, PartialTranslationError } from "@i18n-works/core";
import type { Catalog, TranslateInput, TranslationProvider } from "@i18n-works/core";

/** A provider paired with the name used to refer to it in configuration and log messages. */
export interface NamedProvider {
  name: string;
  provider: TranslationProvider;
}

/** Extracts a printable message from any thrown value. */
const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/**
 * Tries providers in order. Messages a provider did not translate, whether it failed or returned a partial result, are
 * sent to the next provider. A provider that returns without error and leaves messages out is not a failure: its
 * missing keys stay untranslated, as {@link TranslationProvider} allows.
 *
 * Throws the first error only when every provider failed and nothing was translated. Throws a PartialTranslationError
 * when some messages are still missing and at least one provider failed.
 */
export class FallbackProvider implements TranslationProvider {
  /**
   * @param providers Providers in the order they should be tried.
   * @param onFallback Called with a human-readable message each time a provider hands work to the next one.
   */
  public constructor(
    private readonly providers: NamedProvider[],
    private readonly onFallback?: (message: string) => void,
  ) {}

  public async translate(input: TranslateInput): Promise<Catalog> {
    const result: Catalog = {};
    let remaining = input.messages;
    // Kept as a box so that a provider throwing `undefined` still counts as a failure.
    let firstFailure: undefined | { error: unknown };
    let lastError: unknown;

    for (const [index, { name, provider }] of this.providers.entries()) {
      let failure: string | undefined;
      try {
        Object.assign(result, await provider.translate({ ...input, messages: remaining }));
      } catch (error) {
        firstFailure ??= { error };
        lastError = error;
        if (isPartialTranslationError(error)) Object.assign(result, error.partial);
        failure = `failed (${errorMessage(error)})`;
      }
      remaining = remaining.filter((m) => !Object.hasOwn(result, m.id));
      if (remaining.length === 0) return result;

      const next = this.providers.at(index + 1);
      if (next)
        this.onFallback?.(
          `${name} ${failure ?? `left ${remaining.length} messages untranslated`}; sending the rest to ${next.name}.`,
        );
    }

    if (firstFailure === undefined) return result;
    if (Object.keys(result).length === 0) throw firstFailure.error;
    throw new PartialTranslationError(
      `${remaining.length} messages failed to translate: ${errorMessage(lastError)}`,
      result,
      remaining.length,
    );
  }
}
