import { describe, expect, it } from "vitest";

import { extractMessages } from "../src/compiler/extract.js";
import { pruneOrphans, reconcile } from "../src/identity/registry.js";
import type { ExtractedMessage, Registry, RegistryEntry } from "../src/types.js";

const requireEntry = (registry: Registry, source: string): RegistryEntry => {
  const entry = Object.values(registry.entries).find((e) => e.source === source);
  if (entry === undefined) {
    throw new Error(`Expected a ${source} entry`);
  }
  return entry;
};

const message = (start: number, source = "Save", fingerprint = "fp-save"): ExtractedMessage => ({
  component: "App",
  end: start + 4,
  file: "App.tsx",
  fingerprint,
  source,
  start,
});

const code = (name: string): string =>
  `import { t } from "virtual:i18n-works";\nexport const ${name} = () => t("Save");\n`;

describe("registry identity", () => {
  it("keeps IDs in order when offsets cross a digit boundary", () => {
    const initial = [message(9), message(100)];
    const first = reconcile({ costs: {}, entries: {}, version: 1 }, initial);
    const originalIds = first.messages.map((m) => m.id);
    const shifted = [message(105), message(200)];
    const second = reconcile(first.registry, shifted);
    expect(second.messages.map((m) => m.id)).toStrictEqual(originalIds);
    expect(second.ambiguous).toStrictEqual([]);
  });

  it("reports ambiguity when the number of duplicates changes", () => {
    const registry = reconcile({ costs: {}, entries: {}, version: 1 }, [message(1), message(50)]).registry;
    const result = reconcile(registry, [message(1)]);
    expect(result.ambiguous).toStrictEqual(["Save"]);
  });

  it("revives an orphaned ID when the same message returns", () => {
    const first = reconcile({ costs: {}, entries: {}, version: 1 }, [
      message(1, "Save", "fp-save"),
      message(50, "Cancel", "fp-cancel"),
    ]);
    const cancelId = first.messages[1].id;
    reconcile(first.registry, [message(1, "Save", "fp-save")]);
    expect(first.registry.entries[cancelId].status).toBe("orphaned");
    const back = reconcile(first.registry, [message(1, "Save", "fp-save"), message(50, "Cancel", "fp-cancel")]);
    expect(back.messages[1].id).toBe(cancelId);
    expect(first.registry.entries[cancelId].status).toBe("active");
    expect(Object.keys(first.registry.entries)).toHaveLength(2);
  });
});

describe("registry identity across renames and reordering", () => {
  it("keeps a message's ID when its component is renamed and the component order changes", () => {
    const first = reconcile({ costs: {}, entries: {}, version: 1 }, [
      message(1, "Save", "fp-save"),
      { ...message(50, "Save", "fp-save"), component: "Footer" },
    ]);
    const renamed = [
      { ...message(1, "Save", "fp-save"), component: "Toolbar" },
      { ...message(50, "Save", "fp-save"), component: "Footer" },
    ];
    const second = reconcile(first.registry, renamed);
    expect(second.messages.map((m) => m.id)).toStrictEqual(first.messages.map((m) => m.id));
    expect(second.ambiguous).toStrictEqual([]);
  });

  it("pairs by component when the duplicates are reordered", () => {
    const first = reconcile({ costs: {}, entries: {}, version: 1 }, [
      { ...message(1), component: "A" },
      { ...message(50), component: "B" },
    ]);
    const reordered = [
      { ...message(1), component: "B" },
      { ...message(50), component: "A" },
    ];
    const second = reconcile(first.registry, reordered);
    expect(second.messages[0].id).toBe(first.messages[1].id);
    expect(second.messages[1].id).toBe(first.messages[0].id);
  });

  it("keeps the fingerprint stable when the t() call moves to another component", () => {
    const [before] = extractMessages(code("A"), "A.tsx");
    const [after] = extractMessages(code("Submit"), "A.tsx");
    expect(after.fingerprint).toBe(before.fingerprint);
  });
});

describe("registry pruning", () => {
  it("prunes only orphans that have been missing longer than the retention window", () => {
    const now = Date.parse("2026-11-09T00:00:00.000Z");
    const registry = reconcile({ costs: {}, entries: {}, version: 1 }, [
      message(1),
      message(20, "Cancel", "fp-cancel"),
    ]).registry;
    reconcile(registry, [message(1)]);
    const cancel = requireEntry(registry, "Cancel");
    expect(cancel.status).toBe("orphaned");
    cancel.lastSeen = new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString();
    expect(pruneOrphans(registry, 30 * 24 * 60, now)).toStrictEqual([]);
    cancel.lastSeen = new Date(now - 31 * 24 * 60 * 60 * 1000).toISOString();
    const removed = pruneOrphans(registry, 30 * 24 * 60, now);
    expect(removed.map((e) => e.source)).toStrictEqual(["Cancel"]);
    expect(Object.values(registry.entries).map((e) => e.source)).toStrictEqual(["Save"]);
    expect(pruneOrphans(registry, Infinity, now)).toStrictEqual([]);
  });
});
