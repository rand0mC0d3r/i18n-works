import type { ExtractedMessage, Registry } from "../src/types.js";

export const message = (start: number, source = "Save", file = "App.tsx"): ExtractedMessage => ({
  component: "App",
  end: start + source.length,
  file,
  fingerprint: `fp-${source}`,
  source,
  start,
});

export const emptyRegistry = (): Registry => ({ costs: {}, entries: {}, version: 1 });

export const baseInput = {
  costs: false,
  debug: false,
  localeConcurrency: 2,
  orphanRetentionMinutes: 30 * 24 * 60,
  previous: new Map(),
  registry: emptyRegistry(),
  sourceLocale: "en",
};
