import { randomUUID } from "node:crypto";

import { estimateCost } from "../costs.js";
import { pluginError } from "../messages.js";
import type { ExtractedMessage, Registry, RegistryEntry, ResolvedMessage, UsageReport } from "../types.js";

/** Milliseconds in one minute. Converts `orphanRetentionMinutes` to a timestamp offset. */
const MINUTE_MS = 60 * 1000;
/** 30 days. */
export const DEFAULT_ORPHAN_RETENTION_MINUTES = 30 * 24 * 60;

/** A registry with no entries or costs, used when no usable file exists yet. */
export const emptyRegistry = (): Registry => ({ version: 1, entries: {}, costs: {} });

/**
 * Appends one completed AI request to the registry's `costs`, using the same fields as the console log, and returns its
 * `call_` ID. `at` defaults to now.
 */
export function recordCost(
  registry: Registry,
  sourceLocale: string,
  locale: string,
  report: UsageReport,
  at: string = new Date().toISOString(),
): string {
  const id = `call_${randomUUID().replaceAll("-", "").slice(0, 16)}`;
  const cost = estimateCost(report);
  registry.costs[id] = {
    id,
    at,
    sourceLocale,
    locale,
    provider: report.provider,
    model: report.model,
    ids: report.ids,
    ...(report.inputTokens === undefined ? {} : { inputTokens: report.inputTokens }),
    ...(report.outputTokens === undefined ? {} : { outputTokens: report.outputTokens }),
    ...(cost === undefined ? {} : { cost }),
  };
  return id;
}

/** One ordering key for both old and new occurrences, so IDs follow the same position in each list. */
function orderKey(file: string, start: number): string {
  return `${file}:${String(start).padStart(12, "0")}`;
}

/** Splits a stored `file:start` location at its last colon, so a Windows drive letter stays with the file name. */
export function parseLocation(location: string): { file: string; start: number } {
  const split = location.lastIndexOf(":");
  return { file: location.slice(0, split), start: Number(location.slice(split + 1)) };
}

/** Converts a stored location into the same ordering key that {@link orderKey} produces. */
function locationKey(location: string): string {
  const { file, start } = parseLocation(location);
  return orderKey(file, start);
}

/** Sorts `items` in place by a key computed once per item, rather than once per comparison. */
function sortByKey<T>(items: T[], keyOf: (item: T) => string): void {
  const keyed = items.map((item) => ({ item, key: keyOf(item) }));
  keyed.sort((a, b) => a.key.localeCompare(b.key));
  keyed.forEach(({ item }, index) => {
    items[index] = item;
  });
}

/**
 * Pairs each message with a stored entry. Same component name wins, so a renamed or reordered component keeps its IDs;
 * the rest pair by position. Queues keep the sorted order of `previous`, so the first untaken match is used.
 */
function pairEntries(current: ExtractedMessage[], previous: RegistryEntry[]): (RegistryEntry | undefined)[] {
  const pairs = Array.from<RegistryEntry | undefined>({ length: current.length });
  const taken = new Set<RegistryEntry>();
  const byComponent = new Map<string, { entries: RegistryEntry[]; next: number }>();
  for (const entry of previous) {
    const queue = byComponent.get(entry.component) ?? { entries: [], next: 0 };
    queue.entries.push(entry);
    byComponent.set(entry.component, queue);
  }
  current.forEach((message, index) => {
    const queue = byComponent.get(message.component);
    const match = queue && queue.next < queue.entries.length ? queue.entries[queue.next++] : undefined;
    if (match) {
      pairs[index] = match;
      taken.add(match);
    }
  });
  const leftovers = previous.filter((entry) => !taken.has(entry));
  let next = 0;
  current.forEach((_, index) => {
    if (pairs[index] === undefined && next < leftovers.length) pairs[index] = leftovers[next++];
  });
  return pairs;
}

/** Groups `items` by the key that `keyOf` returns, keeping their order within each group. */
function groupByFingerprint<T>(items: T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }
  return groups;
}

/**
 * Pairs the current occurrences of one fingerprint with its active and orphaned entries. A message that finds no active
 * partner and has come back takes the ID of a retained orphan.
 */
function matchOccurrences(
  current: ExtractedMessage[],
  active: RegistryEntry[],
  orphaned: RegistryEntry[],
): (RegistryEntry | undefined)[] {
  const pairs = pairEntries(current, active);
  const returning = current.flatMap((_, index) => (pairs[index] === undefined ? [index] : []));
  const revived = pairEntries(
    returning.map((index) => current[index]),
    orphaned,
  );
  returning.forEach((index, k) => {
    pairs[index] = revived[k];
  });
  return pairs;
}

/** Marks a matched entry active again and refreshes its fields from the message. Returns its ID. */
function reuseEntry(entry: RegistryEntry, message: ExtractedMessage, now: string): string {
  entry.status = "active";
  entry.lastSeen = now;
  entry.source = message.source;
  entry.component = message.component;
  entry.autoPlural = message.autoPlural;
  entry.hint = message.hint;
  entry.location = `${message.file}:${message.start}`;
  return entry.id;
}

/** Creates a registry entry with a fresh `msg_` ID for a message that matched nothing. Returns the ID. */
function addEntry(registry: Registry, message: ExtractedMessage, now: string): string {
  const id = `msg_${randomUUID().replaceAll("-", "").slice(0, 16)}`;
  registry.entries[id] = {
    id,
    source: message.source,
    component: message.component,
    fingerprint: message.fingerprint,
    autoPlural: message.autoPlural,
    hint: message.hint,
    location: `${message.file}:${message.start}`,
    status: "active",
    firstSeen: now,
    lastSeen: now,
  };
  return id;
}

/** Outcome of matching freshly extracted messages against the stored registry. */
export interface ReconcileResult {
  /** The updated registry, mutated in place. Entries not seen this time are marked `orphaned`. */
  registry: Registry;
  /** Sources whose duplicate count changed; their IDs may have moved between occurrences. */
  ambiguous: string[];
  /** The input messages in their original order, each with the ID assigned to it. */
  messages: ResolvedMessage[];
}

/**
 * Assigns a stable ID to every extracted message by matching it against the registry.
 *
 * Messages are grouped by fingerprint. Within a group, old and new occurrences are paired first by component name, then
 * by position. Unmatched messages get a fresh `msg_` ID. Stored entries that match nothing become `orphaned`, and
 * matched entries are reactivated and have their source, component and location refreshed.
 *
 * @param registry Current registry. It is mutated in place.
 * @param messages Messages extracted from the current source.
 * @returns The updated registry, the ambiguous sources, and the messages with their assigned IDs.
 */
export function reconcile(registry: Registry, messages: ExtractedMessage[]): ReconcileResult {
  const now = new Date().toISOString();
  const groups = groupByFingerprint(Object.values(registry.entries), (entry) => entry.fingerprint);
  const incoming = groupByFingerprint(messages, (message) => message.fingerprint);

  const assigned = new Map<ExtractedMessage, string>();
  const seen = new Set<string>();
  const ambiguous: string[] = [];
  for (const [fingerprint, current] of incoming) {
    const group = groups.get(fingerprint) ?? [];
    const active = group.filter((x) => x.status === "active");
    const orphaned = group.filter((x) => x.status === "orphaned");
    // For repeated identical occurrences, preserve IDs by stable source ordering.
    // This survives line shifts and most edits, but deliberately cannot promise identity
    // when indistinguishable duplicates are reordered or independently moved.
    sortByKey(current, (message) => orderKey(message.file, message.start));
    sortByKey(active, (entry) => locationKey(entry.location));
    sortByKey(orphaned, (entry) => locationKey(entry.location));
    if (current.length !== active.length && (current.length > 1 || active.length > 1)) {
      ambiguous.push(current[0].source);
    }
    const pairs = matchOccurrences(current, active, orphaned);
    for (const [index, message] of current.entries()) {
      const candidate = pairs[index];
      const id = candidate ? reuseEntry(candidate, message, now) : addEntry(registry, message, now);
      assigned.set(message, id);
      seen.add(id);
    }
  }
  for (const entry of Object.values(registry.entries)) if (!seen.has(entry.id)) entry.status = "orphaned";
  const resolved = messages.map((message): ResolvedMessage => {
    const id = assigned.get(message);
    if (id === undefined) throw pluginError(`no message ID was assigned to ${message.file}:${message.start}`);
    return { ...message, id };
  });
  return { registry, ambiguous, messages: resolved };
}

/**
 * Deletes orphaned entries that have not been seen in the source for longer than `retentionMinutes`. `lastSeen` is only
 * updated while an entry is active, so for orphans it marks when they disappeared. Returns the removed entries.
 */
export function pruneOrphans(registry: Registry, retentionMinutes: number, now = Date.now()): RegistryEntry[] {
  const cutoff = now - retentionMinutes * MINUTE_MS;
  const removed: RegistryEntry[] = [];
  for (const [id, entry] of Object.entries(registry.entries)) {
    if (entry.status === "orphaned" && Date.parse(entry.lastSeen) <= cutoff) {
      delete registry.entries[id];
      removed.push(entry);
    }
  }
  return removed;
}
