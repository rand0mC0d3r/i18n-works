import type { LocaleFile } from "../io/store.js";
import type { Registry, RegistryEntry } from "../types.js";

/** Translation progress for one locale, measured against the active registry entries. */
export interface LocaleStats {
  /** `translated / total` from 0 to 1. A project with no active messages counts as fully covered. */
  coverage: number;
  locale: string;
  /** IDs of active messages with no translation yet. */
  missing: string[];
  /** Keys in `messages` or `sources` that are no longer active. `i18n-works prune` removes these. */
  orphanedKeys: string[];
  /** IDs of translated active messages whose stored source differs from the current source, so they need re-translating. */
  outdated: string[];
  /** Active messages in the registry. Same for every locale. */
  total: number;
  /** Active messages that have a translation. */
  translated: number;
}

/** Registry-level counts and the orphaned entries that are waiting for pruning. */
interface RegistryStats {
  active: number;
  byComponent: Record<string, number>;
  orphaned: number;
  /** Orphaned entries, least recently seen first. */
  orphans: RegistryEntry[];
  total: number;
}

/** The full statistics report. */
export interface StatsReport {
  /** Mean coverage across locales, or `null` when there are no locale files. */
  averageCoverage: null | number;
  /** One entry per locale file, sorted by locale. */
  locales: LocaleStats[];
  registry: RegistryStats;
}

const countBy = (values: string[]): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const value of values) counts[value] = (counts[value] ?? 0) + 1;
  return counts;
};

/**
 * Computes translation statistics from the registry and the locale files. `locales` maps a locale name to its parsed
 * file and must not include the source locale, because the source locale is not translated.
 */
export function computeStats(registry: Registry, locales: Record<string, LocaleFile>): StatsReport {
  const entries = Object.values(registry.entries);
  const active = entries.filter((entry) => entry.status === "active");
  const activeIds = new Set(active.map((entry) => entry.id));
  const orphans = entries
    .filter((entry) => entry.status === "orphaned")
    .toSorted((a, b) => a.lastSeen.localeCompare(b.lastSeen) || a.id.localeCompare(b.id));

  const localeStats: LocaleStats[] = Object.keys(locales)
    .toSorted((a, b) => a.localeCompare(b))
    .map((locale) => {
      const file = locales[locale];
      const missing = active.filter((entry) => !Object.hasOwn(file.messages, entry.id)).map((entry) => entry.id);
      const outdated = active
        .filter((entry) => Object.hasOwn(file.messages, entry.id) && file.sources[entry.id] !== entry.source)
        .map((entry) => entry.id);
      const orphanedKeys = [...new Set([...Object.keys(file.messages), ...Object.keys(file.sources)])].filter(
        (id) => !activeIds.has(id),
      );
      const total = active.length;
      const translated = total - missing.length;
      return {
        coverage: total === 0 ? 1 : translated / total,
        locale,
        missing: missing.toSorted(),
        orphanedKeys: orphanedKeys.toSorted(),
        outdated: outdated.toSorted(),
        total,
        translated,
      };
    });

  const averageCoverage =
    localeStats.length === 0 ? null : localeStats.reduce((sum, stats) => sum + stats.coverage, 0) / localeStats.length;

  return {
    averageCoverage,
    locales: localeStats,
    registry: {
      active: active.length,
      byComponent: countBy(active.map((entry) => entry.component)),
      orphaned: orphans.length,
      orphans,
      total: entries.length,
    },
  };
}
