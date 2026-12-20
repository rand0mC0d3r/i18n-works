import { logUnreportedUsage, logUsage } from "../costs.js";
import { debugLog } from "../debug.js";
import { isPartialTranslationError } from "../errors.js";
import { pruneLocaleFile } from "../io/store.js";
import type { LocaleFile } from "../io/store.js";
import type { Catalog, TranslationProvider, TranslationRequest, UsageReport } from "../types.js";
import { countSharedTranslations, reviewTranslation } from "./review.js";
import type { ReviewContext } from "./review.js";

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
  /** Kept translations that share their text with a message that has a different source. Zero unless `validation` is on. */
  flagged: number;
  /**
   * Translations rejected this run, counted by reason such as `missing {username}`. They are requested again on the
   * next build.
   */
  rejected: Record<string, number>;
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
  /** Project-wide alias for instructions. */
  guidance?: string | undefined;
  /** Project-wide instructions appended to the provider prompt. */
  instructions?: string | undefined;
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
  /**
   * Also rejects translations that are the source text unchanged or far outside its length, and flags translations
   * shared between messages. Argument, ICU and empty checks always run. Default false.
   */
  validation?: boolean | undefined;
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

/** A locale file after new translations were accepted, and how many were rejected for each reason. */
interface Acceptance {
  file: LocaleFile;
  rejected: Record<string, number>;
}

/**
 * Keeps the previous translations and adds each new one that passes the checks. A request that fails them is left out,
 * so it is requested again on a later run. A translation that drops or renames an argument would format wrongly, so it
 * is rejected rather than shipped.
 */
function acceptTranslations(
  missing: TranslationRequest[],
  translated: Catalog,
  previous: LocaleFile,
  review: ReviewContext,
): Acceptance {
  const messages: Catalog = { ...previous.messages };
  const sources: Catalog = { ...previous.sources };
  const rejected: Record<string, number> = {};
  for (const request of missing) {
    delete messages[request.id];
    delete sources[request.id];
    const text = translated[request.id];
    if (typeof text !== "string") continue;
    const reasons = reviewTranslation(request, text, review);
    for (const reason of reasons) rejected[reason] = (rejected[reason] ?? 0) + 1;
    if (reasons.length > 0) continue;
    messages[request.id] = text;
    sources[request.id] = request.source;
  }
  return { file: { messages, sources }, rejected };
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
  let completed = 0;
  const onUsage =
    costs === true
      ? (report: UsageReport): void => {
          calls.push(report);
          completed += report.ids.length;
          logUsage(sourceLocale, locale, report, completed, missing.length);
        }
      : undefined;
  let translated: Catalog;
  let failed = 0;
  let failure: string | undefined;
  try {
    translated = await provider.translate({
      ...(input.guidance === undefined ? {} : { guidance: input.guidance }),
      ...(input.instructions === undefined ? {} : { instructions: input.instructions }),
      messages: missing,
      sourceLocale,
      targetLocale: locale,
      ...(onUsage === undefined ? {} : { onUsage }),
    });
  } catch (error) {
    if (!isPartialTranslationError(error)) throw error;
    ({ failed, message: failure, partial: translated } = error);
  }
  if (costs === true && calls.length === 0)
    logUnreportedUsage(sourceLocale, locale, Object.keys(translated).length, missing.length);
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
 * same ID. Translations that fail the checks are dropped so they are requested again later, and keys for messages that
 * are no longer active are removed. A partially failed request keeps the translations that did succeed.
 */
export async function translateLocale(input: LocaleTranslationInput): Promise<LocaleTranslation> {
  const { locale, previous, provider, requests, sourceLocale } = input;
  const active = new Set(requests.map((x) => x.id));
  const previousFile = pruneLocaleFile(previous, active).file;

  const missing = requests.filter(
    (x) => !Object.hasOwn(previousFile.messages, x.id) || previousFile.sources[x.id] !== x.source,
  );
  const attempt: TranslationAttempt =
    missing.length > 0 && provider
      ? await requestTranslations(input, provider, missing)
      : { calls: [], failed: 0, translated: {} };
  const review: ReviewContext = { locale, sourceLocale, validation: input.validation === true };
  const accepted = acceptTranslations(missing, attempt.translated, previousFile, review);
  const { file } = accepted;
  const untranslated = requests.filter((x) => !Object.hasOwn(file.messages, x.id)).length;
  return {
    calls: attempt.calls,
    failed: attempt.failed,
    failure: attempt.failure,
    file,
    flagged: review.validation ? countSharedTranslations(requests, file.messages) : 0,
    rejected: accepted.rejected,
    requested: missing.length,
    untranslated,
  };
}
