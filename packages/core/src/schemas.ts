import { array, boolean, literal, narrow, number, object, optional, record, string, union } from "./validator.js";
import type { Schema } from "./validator.js";

// Node-side validation only. Nothing here may be imported by the runtime module, which is embedded via toString().

/** A key that may be absent or explicitly `undefined`, as in options set from unset environment variables. */
const optionalUndefined = <T>(schema: Schema<T>): Schema<T | undefined> & { readonly optional: true } =>
  optional(union(schema, literal(undefined)));

/** Validates a locale file (`messages` and `sources` maps) read from disk. */
export const localeFileSchema = object({ messages: record, sources: record });

/** Validates a registry entry read from `registry.json`. Keys not listed here are dropped from the result. */
export const registryEntrySchema = object({
  autoPlural: optionalUndefined(boolean),
  component: string,
  fingerprint: string,
  firstSeen: string,
  hint: optionalUndefined(string),
  id: string,
  lastSeen: string,
  location: string,
  source: string,
  status: union(literal("active"), literal("orphaned")),
});

/** Validates a recorded AI call read from `registry.json`. Keys not listed here are dropped from the result. */
export const callCostSchema = object({
  at: string,
  cost: optionalUndefined(number),
  id: string,
  ids: array(string),
  inputTokens: optionalUndefined(number),
  locale: string,
  model: string,
  outputTokens: optionalUndefined(number),
  provider: string,
  sourceLocale: string,
});

/**
 * Validates the top level of `registry.json`. Entries and costs are checked one at a time when they are loaded. `costs`
 * is optional so registries written before it existed still load.
 */
export const registryFileSchema = object({ costs: optional(record), entries: record, version: literal(1) });

const nonEmptyString = narrow(string, (value) => value.length > 0, "a non-empty string");

/**
 * A simple BCP 47 tag such as `de`, `zh-Hant-TW` or `en-US-u-ca-buddhist`. Locales become file names, so nothing else
 * is allowed.
 */
export const LOCALE_TAG = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{1,8})*$/u;
const localeTag = narrow(string, (value) => LOCALE_TAG.test(value), "a locale tag");

/**
 * Validates the plugin options. `validateOptions` in `index.ts` runs it at startup and reports every failure at once.
 * Optional keys also accept `undefined`, so options set from possibly-unset environment variables are allowed.
 */
export const optionsSchema = object(
  {
    costs: optionalUndefined(boolean),
    debug: optionalUndefined(boolean),
    delivery: optionalUndefined(union(literal("build"), literal("runtime"))),
    directory: optionalUndefined(nonEmptyString),
    exclude: optionalUndefined(array(string)),
    failOnMissingProvider: optionalUndefined(boolean),
    guidance: optionalUndefined(nonEmptyString),
    include: optionalUndefined(array(string)),
    instructions: optionalUndefined(nonEmptyString),
    locale: optionalUndefined(localeTag),
    localeConcurrency: optionalUndefined(
      narrow(number, (value) => Number.isFinite(value) && Number.isInteger(value) && value >= 1, "an integer >= 1"),
    ),
    locales: array(localeTag),
    onAmbiguous: optionalUndefined(union(literal("warn"), literal("error"))),
    orphanRetentionMinutes: optionalUndefined(
      union(
        narrow(number, (value) => value >= 0, "a number >= 0"),
        literal(Infinity),
      ),
    ),
    provider: optionalUndefined(record),
    sourceLocale: optionalUndefined(localeTag),
    validation: optionalUndefined(boolean),
  },
  "reject",
);
