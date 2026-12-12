import type { LocaleStats, StatsReport } from "@i18n-works/core";

import { NO_INSPECTOR, renderComparison } from "./browse-compare.js";
import type { Inspector } from "./browse-compare.js";
import { NO_COSTS, renderCosts } from "./browse-costs.js";
import type { CostSummary } from "./browse-costs.js";
import { messageTotal, translatedCount } from "./browse-data.js";
import type { Language } from "./browse-data.js";
import { fit, hints, listRow, paintSegments, screenLine, windowAround } from "./browse-layout.js";
import type { ScreenSize, Segment } from "./browse-layout.js";
import type { BrowseState } from "./browse-reduce.js";
import { plainPaint } from "./browse-style.js";
import type { Paint, Role } from "./browse-style.js";

export { type Inspector, NO_INSPECTOR } from "./browse-compare.js";
export { comparisonRows, type Language, messageTotal, withSourceText } from "./browse-data.js";
export type { ScreenSize } from "./browse-layout.js";
export { type BrowseKey, type BrowseState, reduceKey } from "./browse-reduce.js";

/** The start-up evaluation of `prune`, shown above the language list. */
export type PruneNotice = { message: string; status: "unavailable" } | { status: "ready"; summary: PruneSummary };

/** What `prune` would remove, counted by {@link PrunePlan}-style totals. */
interface PruneSummary {
  orphanedEntries: number;
  staleKeys: number;
  unconfiguredFiles: number;
}

/** `true` when `prune` would remove something, so the browser can offer it. */
export function hasPruneWork(notice: PruneNotice | undefined): boolean {
  if (notice?.status !== "ready") return false;
  const { orphanedEntries, staleKeys, unconfiguredFiles } = notice.summary;
  return orphanedEntries + staleKeys + unconfiguredFiles > 0;
}

/** Turns a failed evaluation into a notice that the list can still show. */
export function unavailableNotice(error: unknown): PruneNotice {
  return { message: error instanceof Error ? error.message : String(error), status: "unavailable" };
}

/**
 * Lines drawn around the language list: a header, the prune notice, the registry totals, the components, the status
 * line, two blank lines and the key hints.
 */
const LANGUAGE_CHROME = 8;

/** The colour of a language's progress: empty, complete, or partial in between. */
function progressRole(translated: number, total: number): Role {
  if (translated === 0) return "empty";
  return translated === total ? "complete" : "partial";
}

const percent = (coverage: number): string => `${(coverage * 100).toFixed(1)}%`;

/** How many active registry entries each component has. Empty when there are none. */
function componentSegments(report: StatsReport | undefined): Segment[] {
  const components = Object.entries(report?.registry.byComponent ?? {}).toSorted(([a], [b]) => a.localeCompare(b));
  if (components.length === 0) return [];
  return [
    { role: "hint", text: "By component:" },
    { text: ` ${components.map(([name, count]) => `${name} ${count}`).join(", ")}` },
  ];
}

/** A locale's coverage of the active registry entries, and how many of them are missing, outdated or orphaned. */
function coverageSegments(stats: LocaleStats): Segment[] {
  return [
    { text: ` (${percent(stats.coverage)})` },
    {
      text: ` · ${stats.missing.length} missing · ${stats.outdated.length} outdated · ${stats.orphanedKeys.length} orphaned`,
    },
  ];
}

/**
 * Each language's line in the list: tag, progress (coloured by how complete it is) and a marker on the source. With a
 * registry report, a translated language's progress is counted against the active registry entries, and its coverage,
 * missing, outdated and orphaned counts follow it. The source language has no such counts.
 */
function languageSegments(languages: Language[], sourceLocale: string, report?: StatsReport): Segment[][] {
  const total = messageTotal(languages);
  const width = Math.max(...languages.map(({ locale }) => locale.length));
  return languages.map((language) => {
    const marker: Segment[] = language.locale === sourceLocale ? [{ role: "source", text: " (source)" }] : [];
    const stats = report?.locales.find(({ locale }) => locale === language.locale);
    const progress: Segment[] =
      stats === undefined
        ? [
            { role: progressRole(translatedCount(language), total), text: `${translatedCount(language)}/${total}` },
            { text: " translated" },
          ]
        : [
            { role: progressRole(stats.translated, stats.total), text: `${stats.translated}/${stats.total}` },
            { text: " translated" },
            ...coverageSegments(stats),
          ];
    return [{ role: "language", text: language.locale.padEnd(width) }, { text: "  " }, ...progress, ...marker];
  });
}

/** The prune notice's line: what `prune` would remove, or why it could not be worked out. */
function pruneLine(notice: PruneNotice | undefined): Segment[] {
  const label: Segment = { role: "title", text: "Prune:" };
  if (notice === undefined) return [];
  if (notice.status === "unavailable") return [label, { role: "missing", text: ` unavailable (${notice.message})` }];
  if (!hasPruneWork(notice)) return [label, { text: " nothing to remove." }];
  const { orphanedEntries, staleKeys, unconfiguredFiles } = notice.summary;
  const parts = [
    orphanedEntries > 0 && `${orphanedEntries} orphaned ${orphanedEntries === 1 ? "entry" : "entries"}`,
    staleKeys > 0 && `${staleKeys} stale ${staleKeys === 1 ? "key" : "keys"}`,
    unconfiguredFiles > 0 && `${unconfiguredFiles} unconfigured locale ${unconfiguredFiles === 1 ? "file" : "files"}`,
  ].filter((part): part is string => typeof part === "string");
  return [label, { text: ` ${parts.join(", ")}.` }];
}

/** The registry's totals and the average coverage across locales. Empty without a registry report. */
function registrySegments(report: StatsReport | undefined): Segment[] {
  if (report === undefined) return [];
  const { active, orphaned, total } = report.registry;
  const average =
    report.averageCoverage === null ? [] : [{ text: ` · average coverage ${percent(report.averageCoverage)}` }];
  return [
    { role: "title", text: "Registry:" },
    { text: ` ${total} entries (${active} active, ${orphaned} orphaned)` },
    ...average,
  ];
}

type LanguageListView = "force-translate" | "languages" | "prune";

function languageFooter(view: LanguageListView): Segment[] {
  if (view === "prune") {
    return hints([
      ["y", " prune now"],
      ["any other key", " cancel"],
    ]);
  }
  if (view === "force-translate") {
    return hints([
      ["y", " force translate"],
      ["any other key", " cancel"],
    ]);
  }
  return hints([
    ["↑/↓", " move"],
    ["Enter", " compare"],
    ["x", " prune"],
    ["t", " translate"],
    ["f", " force"],
    ["c", " costs"],
    ["q", " quit"],
  ]);
}

function languageStatusLine(view: LanguageListView, sourceLocale: string, status: string | undefined): Segment[] {
  if (view === "force-translate") {
    return [
      {
        role: "missing",
        text: `Wipe all translations except ${sourceLocale} and re-translate every locale?`,
      },
    ];
  }
  return status === undefined ? [] : [{ text: status }];
}

function renderLanguages(
  state: Extract<BrowseState, { view: LanguageListView }>,
  languages: Language[],
  sourceLocale: string,
  size: ScreenSize,
  paint: Paint,
  notice: PruneNotice | undefined,
  report: StatsReport | undefined,
  status: string | undefined,
): string {
  const { selected } = state;
  const lines = languageSegments(languages, sourceLocale, report);
  const { end, start } = windowAround(selected, lines.length, size.height - LANGUAGE_CHROME);
  const body = lines
    .slice(start, end)
    .map((segments, offset) => listRow(start + offset === selected, fit(segments, size.width - 2), paint));
  const footer = languageFooter(state.view);
  return [
    screenLine(
      [
        { role: "title", text: "Translation files:" },
        { text: ` ${languages.length} languages, source ` },
        { role: "language", text: sourceLocale },
      ],
      size.width,
      paint,
    ),
    screenLine(pruneLine(notice), size.width, paint),
    screenLine(registrySegments(report), size.width, paint),
    screenLine(componentSegments(report), size.width, paint),
    screenLine(languageStatusLine(state.view, sourceLocale, status), size.width, paint),
    "",
    ...body,
    "",
    screenLine(footer, size.width, paint),
  ].join("\n");
}

/**
 * One aligned line per language: tag, progress, coverage and a marker on the source language. With a registry report,
 * the registry totals and components come first, followed by a blank line.
 */
export function formatLanguageList(
  languages: Language[],
  sourceLocale: string,
  report?: StatsReport,
  paint: Paint = plainPaint,
): string[] {
  const rows = languageSegments(languages, sourceLocale, report).map((segments) => paintSegments(segments, paint));
  if (report === undefined) return rows;
  const header = [registrySegments(report), componentSegments(report)]
    .filter((segments) => segments.length > 0)
    .map((segments) => paintSegments(segments, paint));
  return [...header, "", ...rows];
}

/**
 * Draws the current screen as text that fits `size`, coloured with `paint`. Lines are separated by newlines and the
 * last line has none. The comparison's details pane is read through `inspector`, and the language list shows `notice`
 * and the registry `report` above its rows. The costs report is drawn from `costs`.
 */
export function renderScreen(
  state: BrowseState,
  languages: Language[],
  sourceLocale: string,
  size: ScreenSize,
  paint: Paint = plainPaint,
  inspector: Inspector = NO_INSPECTOR,
  notice?: PruneNotice,
  report?: StatsReport,
  status?: string,
  costs: CostSummary = NO_COSTS,
): string {
  if (state.view === "compare") return renderComparison(state, languages, size, paint, inspector);
  if (state.view === "costs") return renderCosts(state.row, costs, size, paint);
  return renderLanguages(state, languages, sourceLocale, size, paint, notice, report, status);
}
