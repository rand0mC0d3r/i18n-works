import { logUnreportedUsage, logUsage } from "../costs.js";
import { debugLog } from "../debug.js";
import { isPartialTranslationError } from "../errors.js";
import { keepsArguments } from "../icu.js";
import { pruneLocaleFile } from "../io/store.js";
import type { LocaleFile } from "../io/store.js";
import type { Catalog, TranslationProvider, TranslationRequest, UsageReport } from "../types.js";

/** Result of {@link translateLocale}: the updated locale file plus counts for reporting. */
export interface LocaleTranslation {
  /** Usage of each AI request that returned translations this run. Empty unless `costs` is enabled. */
  calls: UsageReport[];
  /** Messages whose batch failed at the provider this run. They are requested again on the next build. */
  failed: number;
  /** The provider's error message for the failed batches, if any. */
  failure?: string | undefined;
  /** The updated locale file, to be written to disk. */
  file: LocaleFile;
  /** Messages that needed a translation this run. */
  requested: number;
  /** Messages that had no usable translation after this run, so they show the source text. */
  untranslated: number;
}

/** Inputs for {@link translateLocale}, which brings a single target locale up to date. */
export interface LocaleTranslationInput {
  /**
   * Logs each AI request that produced translations, with its model, tokens and estimated cost. Also returns each
   * request in `calls` so it can be recorded.
   */
  costs?: boolean;
  /** Logs every message sent to the provider and every translation received, with timestamps. */
  debug?: boolean;
  /** Target locale to translate into. */
  locale: string;
  /** The locale file as it currently exists on disk. Its translations are reused when still valid. */
  previous: LocaleFile;
  /** Without a provider, missing messages are left untranslated and reported as such. */
  provider?: TranslationProvider | undefined;
  /** Every message that is currently active. Anything else in `previous` is pruned. */
  requests: TranslationRequest[];
  /** Language the source strings are written in. */
  sourceLocale: string;
}

/** What the provider returned for the missing messages in one run. */
interface TranslationAttempt {
  /** Usage of each request that returned translations, when cost logging is enabled. */
  calls: UsageReport[];
  failed: number;
  failure?: string | undefined;
  /** The translations that came back, keyed by message ID. */
  translated: Catalog;
}

/**
 * Keeps the previous translations and adds each new one that passes the checks. A request that fails them is left out,
 * so it is requested again on a later run.
 */
function acceptTranslations(missing: TranslationRequest[], translated: Catalog, previous: LocaleFile): LocaleFile {
  const messages: Catalog = { ...previous.messages };
  const sources: Catalog = { ...previous.sources };
  for (const request of missing) {
    delete messages[request.id];
    delete sources[request.id];
    const text = translated[request.id];
    if (request.autoPlural === true) {
      const valid =
        typeof text === "string" && text.includes("{count") && text.includes(", plural,") && text.includes("other");
      if (!valid) continue;
    }
    // A translation that drops or renames an argument would format wrongly, so it is requested again instead. An
    // Auto-plural template may add `count` (for example to express "Nobody" at zero) even when its source omits it.
    const allowed = request.autoPlural === true ? ["count"] : [];
    if (typeof text !== "string" || !text.trim() || !keepsArguments(request.source, text, allowed)) continue;
    messages[request.id] = text;
    sources[request.id] = request.source;
  }
  return { messages, sources };
}

/** Sends the missing messages to the provider and logs what is sent and received. */
async function requestTranslations(
  input: LocaleTranslationInput,
  provider: TranslationProvider,
  missing: TranslationRequest[],
): Promise<TranslationAttempt> {
  const { costs, debug, locale, sourceLocale } = input;
  if (debug === true) {
    for (const m of missing)
      debugLog(`sent ${sourceLocale} -> ${locale} ${m.id}: ${JSON.stringify(m.source)} (context: ${m.context})`);
  }
  const calls: UsageReport[] = [];
  const onUsage =
    costs === true
      ? (report: UsageReport): void => {
          calls.push(report);
          logUsage(sourceLocale, locale, report);
        }
      : undefined;
  let translated: Catalog;
  let failed = 0;
  let failure: string | undefined;
  try {
    translated = await provider.translate({
      messages: missing,
      sourceLocale,
      targetLocale: locale,
      ...(onUsage === undefined ? {} : { onUsage }),
    });
  } catch (error) {
    if (!isPartialTranslationError(error)) throw error;
    translated = error.partial;
    failed = error.failed;
    failure = error.message;
  }
  if (costs === true && calls.length === 0) logUnreportedUsage(sourceLocale, locale, Object.keys(translated).length);
  if (debug === true) {
    for (const m of missing) {
      const text = translated[m.id];
      debugLog(
        `received ${sourceLocale} -> ${locale} ${m.id}: ${typeof text === "string" ? JSON.stringify(text) : "(no translation)"}`,
      );
    }
  }
  return { calls, failed, failure, translated };
}

/**
 * Brings one locale up to date. Messages are re-requested when they are new or when their source text changed under the
 * same ID. Empty translations, and translations that change the arguments of an ICU source, are dropped so they are
 * requested again later, and keys for messages that are no longer active are removed. A partially failed request keeps
 * the translations that did succeed.
 */
export async function translateLocale(input: LocaleTranslationInput): Promise<LocaleTranslation> {
  const { previous, provider, requests } = input;
  const active = new Set(requests.map((x) => x.id));
  const previousFile = pruneLocaleFile(previous, active).file;

  const missing = requests.filter(
    (x) => !Object.hasOwn(previousFile.messages, x.id) || previousFile.sources[x.id] !== x.source,
  );
  const attempt: TranslationAttempt =
    missing.length > 0 && provider
      ? await requestTranslations(input, provider, missing)
      : { calls: [], failed: 0, translated: {} };
  const file = acceptTranslations(missing, attempt.translated, previousFile);
  const untranslated = requests.filter((x) => !Object.hasOwn(file.messages, x.id)).length;
  return {
    calls: attempt.calls,
    failed: attempt.failed,
    failure: attempt.failure,
    file,
    requested: missing.length,
    untranslated,
  };
}
