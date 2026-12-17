import path from "node:path";

import { pluginError } from "./messages.js";
import { optionsSchema } from "./schemas.js";
import type { ProviderConfig } from "./types.js";
import { safeParse } from "./validator.js";

/** File in the Vite root that holds every plugin option. `vite.config` only calls `i18nWorks()`. */
export const CONFIG_FILE_NAME = "i18n-works.config.js";

export interface I18nWorksOptions {
  /**
   * Log each AI request that produced translations: when it ran, the message IDs, the model and provider used, token
   * counts and the estimated cost in USD. Costs are estimated from a built-in price table, so models without a price
   * show "cost unknown". Default false.
   */
  costs?: boolean;
  /** Log each message sent to the translation provider and each translation received, with timestamps. Default false. */
  debug?: boolean;
  /**
   * "build" (default) compiles one locale per build. "runtime" ships every catalogue and switches locale in the browser
   * via `setLocale()` from the `virtual:i18n-works` module.
   */
  delivery?: "build" | "runtime";
  directory?: string;
  exclude?: string[];
  failOnMissingProvider?: boolean;
  /** Alias for instructions. */
  guidance?: string;
  include?: string[];
  /** Project-wide instructions appended to every translation prompt. */
  instructions?: string;
  /** Compile this build for one locale. Defaults to sourceLocale; set I18N_WORKS_LOCALE for CI matrix builds. */
  locale?: string;
  /**
   * Locales translated at the same time. Default 2. The provider's `concurrency` option caps the batches in flight
   * across all locales, so the total number of parallel requests does not multiply with this value.
   */
  localeConcurrency?: number;
  locales: string[];
  onAmbiguous?: "error" | "warn";
  /**
   * Minutes an orphaned message (one no longer in the source) is kept in the registry before it is deleted. Default
   * 43200 (30 days). `0` deletes orphans on the next build; `Infinity` keeps them forever.
   */
  orphanRetentionMinutes?: number;
  /**
   * One provider, or named providers such as `{ primary: "anthropic", anthropic, openai }`. The primary is tried first;
   * when it fails, messages it did not translate go to the next configured provider.
   */
  provider?: ProviderConfig;
  sourceLocale?: string;
  /**
   * Adds heuristic checks to AI translations. A translation that is the source text unchanged (across languages) or far
   * outside the source's length is rejected and requested again. Identical translations of different messages are
   * flagged in the build report. Placeholder, ICU and empty checks always run. Default false.
   */
  validation?: boolean;
}

/** Identity helper providing type checking and autocompletion in `i18n-works.config.js` or `.ts`. */
export function defineConfig(options: I18nWorksOptions): I18nWorksOptions {
  return options;
}

/** Absolute path of the options file for a Vite root. */
export function configFilePath(root: string): string {
  return path.resolve(root, CONFIG_FILE_NAME);
}

/** Throws a single error listing every invalid option, so a misconfigured plugin fails at startup. */
export function validateOptions(options: unknown): asserts options is I18nWorksOptions {
  const result = safeParse(optionsSchema, options);
  if (result.ok) return;
  const details = result.issues.map((issue) => `${issue.path.join(".") || "options"}: ${issue.message}`).join("; ");
  throw pluginError(
    `invalid options in ${CONFIG_FILE_NAME} (${details}). Fix or remove these keys; the README lists every option.`,
  );
}
