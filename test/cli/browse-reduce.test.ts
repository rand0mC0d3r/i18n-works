import { describe, expect, it } from "vitest";

import {
  type BrowseState,
  hasPruneWork,
  type PruneNotice,
  reduceKey,
  unavailableNotice,
} from "../../src/cli/browse-model.js";
import { compare, de, language, languages, list, press } from "./browse-model.helpers.js";

const noSource = (state: BrowseState) => reduceKey(state, { name: "return" }, languages, "xx");
const at = (row: number) => compare(0, 1, row);
const ready = (orphanedEntries: number, staleKeys: number, unconfiguredFiles: number): PruneNotice => ({
  status: "ready",
  summary: { orphanedEntries, staleKeys, unconfiguredFiles },
});

describe("reduceKey list", () => {
  it("quits on q and Ctrl+C only", () => {
    expect(press(list(0), "q")).toBeNull();
    expect(press(list(0), "c", { ctrl: true })).toBeNull();
    expect(press(list(0), "c")).toEqual({ row: 0, selected: 0, view: "costs" });
    expect(press(list(0), "x", { ctrl: true })).toEqual(list(0));
  });

  it("moves the cursor in the list and clamps it at both ends", () => {
    expect(press(list(0), "down")).toEqual(list(1));
    expect(press(list(1), "j")).toEqual(list(2));
    expect(press(list(2), "down")).toEqual(list(2));
    expect(press(list(0), "up")).toEqual(list(0));
    expect(press(list(2), "k")).toEqual(list(1));
  });

  it("ignores other keys in the list", () => {
    expect(press(list(1), "x")).toEqual(list(1));
  });

  it("asks to prune on x only when there is work to prune", () => {
    expect(reduceKey(list(1), { name: "x" }, languages, "en", true)).toEqual({ selected: 1, view: "prune" });
    expect(reduceKey(list(1), { name: "x" }, languages, "en", false)).toEqual(list(1));
  });

  it("returns to the list on any key but q, so the prune question is cancelled", () => {
    const asking: BrowseState = { selected: 2, view: "prune" };
    expect(reduceKey(asking, { name: "n" }, languages, "en", true)).toEqual(list(2));
    expect(reduceKey(asking, { name: "escape" }, languages, "en", true)).toEqual(list(2));
    expect(reduceKey(asking, { name: "q" }, languages, "en", true)).toBeNull();
  });
});

describe("reduceKey comparison", () => {
  it("opens the comparison with the source language on the right", () => {
    expect(press(list(1), "return")).toEqual(compare(1, 0));
    expect(press(list(2), "enter")).toEqual(compare(2, 0));
  });

  it("opens the comparison with the next language when the selected one is the source", () => {
    expect(press(list(0), "return")).toEqual(compare(0, 1));
  });

  it("wraps to the next language when the source locale is not in the list", () => {
    expect(noSource(list(1))).toEqual(compare(1, 2));
    expect(noSource(list(2))).toEqual(compare(2, 0));
  });

  it("moves one row at a time, page by page, and to both ends", () => {
    const rows = 25;
    const many = [language("en", Object.fromEntries(Array.from({ length: rows }, (_, i) => [`k${i}`, "x"]))), de];
    expect(press(at(0), "down", {}, many)).toEqual(at(1));
    expect(press(at(1), "j", {}, many)).toEqual(at(2));
    expect(press(at(0), "up", {}, many)).toEqual(at(0));
    expect(press(at(2), "k", {}, many)).toEqual(at(1));
    expect(press(at(0), "pagedown", {}, many)).toEqual(at(10));
    expect(press(at(20), "pagedown", {}, many)).toEqual(at(25));
    expect(press(at(5), "pageup", {}, many)).toEqual(at(0));
    expect(press(at(3), "end", {}, many)).toEqual(at(25));
    expect(press(at(3), "home", {}, many)).toEqual(at(0));
  });

  it("keeps the row within an empty comparison", () => {
    const empty = [language("en"), language("de")];
    expect(press(compare(0, 1), "down", {}, empty)).toEqual(compare(0, 1, 0));
    expect(press(compare(0, 1), "end", {}, empty)).toEqual(compare(0, 1, 0));
  });
});

describe("reduceKey comparison files and details", () => {
  it("changes the left file with left and right arrows, wrapping at both ends", () => {
    expect(press(compare(0, 1), "right")).toEqual(compare(1, 1));
    expect(press(compare(2, 1), "right")).toEqual(compare(0, 1));
    expect(press(compare(0, 1), "left")).toEqual(compare(2, 1));
  });

  it("re-clamps the row when the new pair has fewer rows", () => {
    expect(press(compare(2, 0, 2), "left")).toEqual(compare(1, 0, 1));
  });

  it("changes the right file with Tab and Shift+Tab, wrapping at both ends", () => {
    expect(press(compare(0, 1), "tab")).toEqual(compare(0, 2));
    expect(press(compare(0, 2), "tab")).toEqual(compare(0, 0));
    expect(press(compare(0, 0), "tab", { shift: true })).toEqual(compare(0, 2));
    expect(press(compare(0, 2), "tab", { shift: true })).toEqual(compare(0, 1));
  });

  it("goes back to the list at the left language on Escape or Backspace", () => {
    expect(press(compare(2, 0, 1), "escape")).toEqual(list(2));
    expect(press(compare(1, 0), "backspace")).toEqual(list(1));
  });

  it("ignores other keys in the comparison", () => {
    expect(press(compare(0, 1, 1), "x")).toEqual(compare(0, 1, 1));
  });

  it("toggles the details pane on p without moving the cursor or the files", () => {
    expect(press(compare(0, 1, 1), "p")).toEqual(compare(0, 1, 1, false));
    expect(press(compare(0, 1, 1, false), "p")).toEqual(compare(0, 1, 1));
  });
});

describe("prune notices", () => {
  it("offers a prune only when the evaluation found something to remove", () => {
    expect(hasPruneWork(undefined)).toBe(false);
    expect(hasPruneWork({ message: "no config", status: "unavailable" })).toBe(false);
    expect(hasPruneWork(ready(0, 0, 0))).toBe(false);
    expect(hasPruneWork(ready(0, 1, 0))).toBe(true);
    expect(hasPruneWork(ready(1, 0, 0))).toBe(true);
  });

  it("describes a failed evaluation by its message", () => {
    expect(unavailableNotice(new Error("bad config"))).toEqual({ message: "bad config", status: "unavailable" });
    expect(unavailableNotice("oops")).toEqual({ message: "oops", status: "unavailable" });
  });
});
