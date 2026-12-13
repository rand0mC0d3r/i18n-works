import path from "node:path";

import type { LocaleFile, LocaleStats, RegistryEntry, StatsReport } from "@i18n-works/core";

import { summarizeCosts } from "../src/browse-costs.js";
import type { CostSummary } from "../src/browse-costs.js";
import { withSourceText } from "../src/browse-model.js";
import type { Inspector, Language, PruneNotice } from "../src/browse-model.js";
import { COST_CALLS, JSON_PREVIEW, MESSAGES, PADDED_SOURCE, SAVE_DOC_OFFSET, SOURCE_FILE_REL } from "./fixture-data.js";
import type { MessageTuple } from "./fixture-data.js";

/** Fixture dataset passed into the real `browse` renderers to capture documentation screenshots. */
export interface BrowsePhotoFixture {
  costs: CostSummary;
  inspector: Inspector;
  jsonPreview: string;
  languages: Language[];
  notice: PruneNotice;
  report: StatsReport;
}

function makeLocaleFile(pick: (row: MessageTuple) => string | undefined, includeSources = true): LocaleFile {
  const messages: Record<string, string> = {};
  const sources: Record<string, string> = {};
  for (const row of MESSAGES) {
    const [id, source] = row;
    const value = pick(row);
    if (value !== undefined) {
      messages[id] = value;
      if (includeSources) sources[id] = source;
    }
  }
  return { messages, sources };
}

function localeStats(
  locale: string,
  translated: number,
  missing: string[],
  outdated: string[] = [],
  orphanedKeys: string[] = [],
): LocaleStats {
  const total = MESSAGES.length;
  return { coverage: translated / total, locale, missing, orphanedKeys, outdated, total, translated };
}

function buildReport(): StatsReport {
  const total = MESSAGES.length;
  const locales: LocaleStats[] = [
    localeStats("de", total, []),
    localeStats("es", 16, ["msg_07e8680677044205", "msg_0b9c61aa92284ebe"], ["msg_ea354074c68e4d24"], ["msg_old_0001"]),
    localeStats("fr", total, []),
    localeStats("it", 17, ["msg_0b9c61aa92284ebe"]),
    localeStats(
      "ja",
      14,
      ["msg_e9fd23bd43754fb5", "msg_a33b20de3efe4e3d", "msg_07e8680677044205", "msg_0b9c61aa92284ebe"],
      [],
      ["msg_old_0001", "msg_old_0002"],
    ),
    localeStats(
      "pt",
      0,
      MESSAGES.map(([id]) => id),
    ),
  ];
  const averageCoverage = locales.reduce((sum, item) => sum + item.coverage, 0) / locales.length;
  return {
    averageCoverage,
    locales,
    registry: {
      active: total,
      byComponent: { App: 3, Checkout: 4, DocumentBar: 7, Settings: 4 },
      orphaned: 2,
      orphans: [],
      total: total + 2,
    },
  };
}

/** Builds a representative multi-locale fixture so every `browse` view and colour state is visible. */
export function createBrowsePhotoFixture(cwd: string): BrowsePhotoFixture {
  const sourceFile = path.resolve(cwd, SOURCE_FILE_REL);
  const rawLanguages: Language[] = [
    { file: makeLocaleFile((row) => row[3]), locale: "de" },
    { file: makeLocaleFile((row) => row[1], false), locale: "en" },
    { file: makeLocaleFile((row) => row[2]), locale: "es" },
    { file: makeLocaleFile((row) => row[4]), locale: "fr" },
    { file: makeLocaleFile((row) => row[5]), locale: "it" },
    { file: makeLocaleFile((row) => row[6]), locale: "ja" },
    { file: { messages: {}, sources: {} }, locale: "pt" },
  ];
  const inspector: Inspector = {
    entry(id: string): RegistryEntry | undefined {
      if (id !== "msg_923318e749b24471") return undefined;
      return {
        component: "DocumentBar",
        fingerprint: "DocumentBar:Save the current document",
        firstSeen: "2026-12-05T13:58:15.355Z",
        hint: "primary toolbar button",
        id,
        lastSeen: "2026-12-12T18:58:00.000Z",
        location: `${sourceFile}:${SAVE_DOC_OFFSET}`,
        source: "Save the current document",
        status: "active",
      };
    },
    readSource(file: string): string | undefined {
      return file === sourceFile ? PADDED_SOURCE : undefined;
    },
  };
  return {
    costs: summarizeCosts(COST_CALLS),
    inspector,
    jsonPreview: JSON_PREVIEW,
    languages: withSourceText(rawLanguages, "en"),
    notice: { status: "ready", summary: { orphanedEntries: 2, staleKeys: 3, unconfiguredFiles: 0 } },
    report: buildReport(),
  };
}
