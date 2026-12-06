import { describe, expect, it, vi } from "vitest";

import { NO_COSTS } from "../../src/cli/browse-costs.js";
import { NO_INSPECTOR } from "../../src/cli/browse-model.js";
import { type BrowserData, runBrowser } from "../../src/cli/browse-terminal.js";
import { CLEAR, ENTER, languages, LEAVE, press, streams, tick } from "./browse-terminal.helpers.js";

describe("runBrowser lifecycle", () => {
  it("draws the list, opens a comparison, and restores the terminal on quit", async () => {
    const { input, output, written } = streams({ columns: 60, rows: 12, tty: true });
    const done = runBrowser(languages, "en", { input, output });
    await tick();
    expect(written().startsWith(ENTER + CLEAR)).toBeTruthy();
    expect(written()).toContain("Translation files: 2 languages, source en");

    await press(input, "\u001B[B", "\r");
    expect(written()).toContain("de (1/2)");

    await press(input, "q");
    await done;
    expect(input.setRawMode).toHaveBeenNthCalledWith(1, true);
    expect(input.setRawMode).toHaveBeenLastCalledWith(false);
    expect(input.isPaused()).toBeTruthy();
    expect(written().endsWith(LEAVE)).toBeTruthy();
  });

  it("does not change raw mode on a non-TTY input and exits on Ctrl+C", async () => {
    const { input, output, written } = streams();
    const done = runBrowser(languages, "en", { input, output });
    await tick();
    await press(input, "\u0003");
    await done;
    expect(input.setRawMode).not.toHaveBeenCalled();
    expect(written().endsWith(LEAVE)).toBeTruthy();
  });

  it("ignores key events that carry no key", async () => {
    const { frames, input, output } = streams();
    const done = runBrowser(languages, "en", { input, output });
    await tick();
    input.emit("keypress", undefined, undefined);
    expect(frames()).toBe(1);
    await press(input, "q");
    await done;
  });
});

describe("runBrowser sizing", () => {
  it("redraws on resize and stops listening once the browser has exited", async () => {
    const { frames, input, output } = streams({ columns: 40, rows: 10 });
    const done = runBrowser(languages, "en", { input, output });
    await tick();
    output.emit("resize");
    expect(frames()).toBe(2);
    await press(input, "q");
    await done;
    output.emit("resize");
    expect(frames()).toBe(2);
  });

  it("falls back to an 80 by 24 screen when the output reports no size or a zero one", async () => {
    const { input, output, written } = streams();
    const done = runBrowser(languages, "en", { input, output });
    await tick();
    expect(written()).toContain("Enter compare · x prune · t translate · c costs · q quit");
    await press(input, "q");
    await done;

    const zero = streams({ columns: 0, rows: 0 });
    const zeroDone = runBrowser(languages, "en", { input: zero.input, output: zero.output });
    await tick();
    expect(zero.written()).toContain("de  1/2");
    await press(zero.input, "q");
    await zeroDone;
  });
});

describe("runBrowser colours and costs", () => {
  it("colours the screen on a terminal, unless NO_COLOR is set", async () => {
    const coloured = streams({ columns: 60, rows: 12, tty: true });
    const colouredDone = runBrowser(languages, "en", { env: {}, input: coloured.input, output: coloured.output });
    await tick();
    expect(coloured.written()).toContain("\u001B[");
    await press(coloured.input, "q");
    await colouredDone;

    const plain = streams({ columns: 60, rows: 12, tty: true });
    const plainDone = runBrowser(languages, "en", {
      env: { NO_COLOR: "1" },
      input: plain.input,
      output: plain.output,
    });
    await tick();
    expect(plain.written()).not.toMatch(/\[[\d;]*m/u);
    await press(plain.input, "q");
    await plainDone;
  });

  it("opens the costs report on c and returns to the language list on escape", async () => {
    const { input, output, written } = streams({ columns: 80, rows: 12, tty: true });
    const done = runBrowser(languages, "en", { costs: NO_COSTS, env: { NO_COLOR: "1" }, input, output });
    await tick();
    await press(input, "c");
    expect(written()).toContain("No AI calls recorded yet.");
    await press(input, "\u001B");
    expect(written()).toContain("Translation files: 2 languages, source en");
    await press(input, "q");
    await done;
  });
});

describe("runBrowser translate", () => {
  it("runs the translation on t, shows progress, then the result and the reloaded languages", async () => {
    let finish: ((data: BrowserData) => void) | undefined;
    const translate = vi.fn<() => Promise<BrowserData>>(
      () =>
        new Promise<BrowserData>((resolve) => {
          finish = resolve;
        }),
    );
    const { input, output, written } = streams({ columns: 80, rows: 12, tty: true });
    const done = runBrowser(languages, "en", { env: { NO_COLOR: "1" }, input, output, translate });
    await tick();
    await press(input, "t");
    expect(translate).toHaveBeenCalledOnce();
    expect(written()).toContain("Translating every locale...");

    await press(input, "q");
    expect(written().endsWith(LEAVE)).toBeFalsy();

    finish?.({
      costs: NO_COSTS,
      inspector: NO_INSPECTOR,
      languages,
      notice: { status: "ready", summary: { orphanedEntries: 0, staleKeys: 0, unconfiguredFiles: 0 } },
      report: undefined,
      status: "Translated de.",
    });
    await tick();
    expect(written()).toContain("Translated de.");
    expect(written().slice(written().lastIndexOf(CLEAR))).not.toContain("Translating every locale...");

    await press(input, "q");
    await done;
  });
});

describe("runBrowser translate failures and ignored keys", () => {
  it("shows the failure in the status line and keeps the browser open", async () => {
    const translate = vi.fn<() => Promise<BrowserData>>(() => Promise.reject(new Error("provider offline")));
    const { input, output, written } = streams({ columns: 80, rows: 12, tty: true });
    const done = runBrowser(languages, "en", { env: { NO_COLOR: "1" }, input, output, translate });
    await tick();
    await press(input, "t");
    expect(written()).toContain("Translation failed: provider offline");
    expect(written()).toContain("Translation files: 2 languages, source en");
    await press(input, "q");
    await done;
  });

  it("ignores t when no translate callback is given, and ignores it on the comparison view", async () => {
    const translate = vi.fn<() => Promise<BrowserData>>(() =>
      Promise.resolve({ costs: NO_COSTS, inspector: NO_INSPECTOR, languages, notice: undefined, report: undefined }),
    );
    const plain = streams({ columns: 80, rows: 12, tty: true });
    const plainDone = runBrowser(languages, "en", {
      env: { NO_COLOR: "1" },
      input: plain.input,
      output: plain.output,
    });
    await tick();
    await press(plain.input, "t");
    expect(plain.written()).not.toContain("Translating");
    await press(plain.input, "q");
    await plainDone;

    const { input, output, written } = streams({ columns: 80, rows: 12, tty: true });
    const done = runBrowser(languages, "en", { env: { NO_COLOR: "1" }, input, output, translate });
    await tick();
    await press(input, "\r", "t");
    expect(translate).not.toHaveBeenCalled();
    expect(written()).not.toContain("Translating");
    await press(input, "q");
    await done;
  });
});
