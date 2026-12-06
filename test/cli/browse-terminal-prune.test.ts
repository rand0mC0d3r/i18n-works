import { describe, expect, it, vi } from "vitest";

import { NO_COSTS } from "../../src/cli/browse-costs.js";
import { NO_INSPECTOR, type PruneNotice } from "../../src/cli/browse-model.js";
import { type BrowserData, runBrowser } from "../../src/cli/browse-terminal.js";
import { languages, LEAVE, press, streams, tick } from "./browse-terminal.helpers.js";

describe("runBrowser", () => {
  describe("prune", () => {
    const pending: PruneNotice = {
      status: "ready",
      summary: { orphanedEntries: 1, staleKeys: 0, unconfiguredFiles: 0 },
    };
    const quiet: BrowserData = {
      costs: NO_COSTS,
      inspector: NO_INSPECTOR,
      languages,
      notice: { status: "ready", summary: { orphanedEntries: 0, staleKeys: 0, unconfiguredFiles: 0 } },
      report: undefined,
    };

    it("asks before pruning: x opens the question, y prunes and redraws with the new notice", async () => {
      const prune = vi.fn<() => Promise<BrowserData>>(() => Promise.resolve(quiet));
      const { input, output, written } = streams({ columns: 80, rows: 12, tty: true });
      const done = runBrowser(languages, "en", { env: { NO_COLOR: "1" }, input, notice: pending, output, prune });
      await tick();
      expect(written()).toContain("Prune: 1 orphaned entry.");

      await press(input, "x");
      expect(written()).toContain("y prune now · any other key cancel");
      expect(prune).not.toHaveBeenCalled();

      await press(input, "y");
      expect(prune).toHaveBeenCalledOnce();
      expect(written()).toContain("Prune: nothing to remove.");
      expect(written()).toContain("Enter compare · x prune · t translate · c costs · q quit");

      await press(input, "q");
      await done;
    });

    it("cancels the question on any key other than y", async () => {
      const prune = vi.fn<() => Promise<BrowserData>>(() => Promise.resolve(quiet));
      const { input, output, written } = streams({ columns: 80, rows: 12, tty: true });
      const done = runBrowser(languages, "en", { env: { NO_COLOR: "1" }, input, notice: pending, output, prune });
      await tick();
      await press(input, "x", "n");
      expect(prune).not.toHaveBeenCalled();
      expect(written().endsWith("Enter compare · x prune · t translate · c costs · q quit")).toBe(true);
      await press(input, "q");
      await done;
    });

    it("shows why the prune failed and keeps the languages", async () => {
      const prune = vi.fn<() => Promise<BrowserData>>(() => Promise.reject(new Error("disk full")));
      const { input, output, written } = streams({ columns: 80, rows: 12, tty: true });
      const done = runBrowser(languages, "en", { env: { NO_COLOR: "1" }, input, notice: pending, output, prune });
      await tick();
      await press(input, "x", "y");
      expect(written()).toContain("Prune: unavailable (disk full)");
      expect(written()).toContain("Translation files: 2 languages, source en");
      await press(input, "q");
      await done;
    });

    it("ignores keys while a prune is running", async () => {
      let finish: ((data: BrowserData) => void) | undefined;
      const prune = vi.fn<() => Promise<BrowserData>>(
        () =>
          new Promise<BrowserData>((resolve) => {
            finish = resolve;
          }),
      );
      const { input, output, written } = streams({ columns: 80, rows: 12, tty: true });
      const done = runBrowser(languages, "en", { env: { NO_COLOR: "1" }, input, notice: pending, output, prune });
      await tick();
      await press(input, "x", "y", "q");
      expect(written().endsWith(LEAVE)).toBe(false);
      finish?.(quiet);
      await tick();
      expect(written()).toContain("Prune: nothing to remove.");
      await press(input, "q");
      await done;
    });

    it("does not offer the prune question without a prune callback or without work to do", async () => {
      const { input, output, written } = streams({ columns: 80, rows: 12, tty: true });
      const done = runBrowser(languages, "en", { env: { NO_COLOR: "1" }, input, notice: pending, output });
      await tick();
      await press(input, "x");
      expect(written()).not.toContain("y prune now");
      await press(input, "q");
      await done;
    });
  });
});
