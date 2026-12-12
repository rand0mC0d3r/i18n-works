import { hasPruneWork, reduceKey, unavailableNotice } from "../src/browse-model.js";
import type { BrowseState, PruneNotice } from "../src/browse-model.js";
import { compare, de, language, languages, list, press } from "./browse-model.helpers.js";

const noSource = (state: BrowseState): BrowseState | null => reduceKey(state, { name: "return" }, languages, "xx");
const at = (row: number): BrowseState => compare(0, 1, row);
const ready = (orphanedEntries: number, staleKeys: number, unconfiguredFiles: number): PruneNotice => ({
  status: "ready",
  summary: { orphanedEntries, staleKeys, unconfiguredFiles },
});

describe("reduceKey list", () => {
  it("quits on q and Ctrl+C only", () => {
    expect(press(list(0), "q")).toBeNull();
    expect(press(list(0), "c", { ctrl: true })).toBeNull();
    expect(press(list(0), "c")).toStrictEqual({ row: 0, selected: 0, view: "costs" });
    expect(press(list(0), "x", { ctrl: true })).toStrictEqual(list(0));
  });

  it("moves the cursor in the list and clamps it at both ends", () => {
    expect(press(list(0), "down")).toStrictEqual(list(1));
    expect(press(list(1), "j")).toStrictEqual(list(2));
    expect(press(list(2), "down")).toStrictEqual(list(2));
    expect(press(list(0), "up")).toStrictEqual(list(0));
    expect(press(list(2), "k")).toStrictEqual(list(1));
  });

  it("ignores other keys in the list", () => {
    expect(press(list(1), "x")).toStrictEqual(list(1));
  });

  it("asks to prune on x only when there is work to prune", () => {
    expect(reduceKey(list(1), { name: "x" }, languages, "en", true)).toStrictEqual({ selected: 1, view: "prune" });
    expect(reduceKey(list(1), { name: "x" }, languages, "en", false)).toStrictEqual(list(1));
  });

  it("returns to the list on any key but q, so the prune question is cancelled", () => {
    const asking: BrowseState = { selected: 2, view: "prune" };
    expect(reduceKey(asking, { name: "n" }, languages, "en", true)).toStrictEqual(list(2));
    expect(reduceKey(asking, { name: "escape" }, languages, "en", true)).toStrictEqual(list(2));
    expect(reduceKey(asking, { name: "q" }, languages, "en", true)).toBeNull();
  });

  it("asks to confirm force translate on f only when enabled, and cancels on any key but q", () => {
    expect(reduceKey(list(1), { name: "f" }, languages, "en", false, undefined, true)).toStrictEqual({
      selected: 1,
      view: "force-translate",
    });
    expect(reduceKey(list(1), { name: "f" }, languages, "en", false, undefined, false)).toStrictEqual(list(1));
    const asking: BrowseState = { selected: 1, view: "force-translate" };
    expect(reduceKey(asking, { name: "n" }, languages, "en", false, undefined, true)).toStrictEqual(list(1));
    expect(reduceKey(asking, { name: "escape" }, languages, "en", false, undefined, true)).toStrictEqual(list(1));
    expect(reduceKey(asking, { name: "q" }, languages, "en", false, undefined, true)).toBeNull();
  });
});

describe("reduceKey comparison", () => {
  it("opens the comparison with the source language on the right", () => {
    expect(press(list(1), "return")).toStrictEqual(compare(1, 0));
    expect(press(list(2), "enter")).toStrictEqual(compare(2, 0));
  });

  it("opens the comparison with the next language when the selected one is the source", () => {
    expect(press(list(0), "return")).toStrictEqual(compare(0, 1));
  });

  it("wraps to the next language when the source locale is not in the list", () => {
    expect(noSource(list(1))).toStrictEqual(compare(1, 2));
    expect(noSource(list(2))).toStrictEqual(compare(2, 0));
  });

  it("moves one row at a time, page by page, and to both ends", () => {
    const rows = 25;
    const many = [language("en", Object.fromEntries(Array.from({ length: rows }, (_, i) => [`k${i}`, "x"]))), de];
    expect(press(at(0), "down", {}, many)).toStrictEqual(at(1));
    expect(press(at(1), "j", {}, many)).toStrictEqual(at(2));
    expect(press(at(0), "up", {}, many)).toStrictEqual(at(0));
    expect(press(at(2), "k", {}, many)).toStrictEqual(at(1));
    expect(press(at(0), "pagedown", {}, many)).toStrictEqual(at(10));
    expect(press(at(20), "pagedown", {}, many)).toStrictEqual(at(25));
    expect(press(at(5), "pageup", {}, many)).toStrictEqual(at(0));
    expect(press(at(3), "end", {}, many)).toStrictEqual(at(25));
    expect(press(at(3), "home", {}, many)).toStrictEqual(at(0));
  });

  it("keeps the row within an empty comparison", () => {
    const empty = [language("en"), language("de")];
    expect(press(compare(0, 1), "down", {}, empty)).toStrictEqual(compare(0, 1, 0));
    expect(press(compare(0, 1), "end", {}, empty)).toStrictEqual(compare(0, 1, 0));
  });
});

describe("reduceKey comparison files and details", () => {
  it("changes the left file with left and right arrows, wrapping at both ends", () => {
    expect(press(compare(0, 1), "right")).toStrictEqual(compare(1, 1));
    expect(press(compare(2, 1), "right")).toStrictEqual(compare(0, 1));
    expect(press(compare(0, 1), "left")).toStrictEqual(compare(2, 1));
  });

  it("re-clamps the row when the new pair has fewer rows", () => {
    expect(press(compare(2, 0, 2), "left")).toStrictEqual(compare(1, 0, 1));
  });

  it("changes the right file with Tab and Shift+Tab, wrapping at both ends", () => {
    expect(press(compare(0, 1), "tab")).toStrictEqual(compare(0, 2));
    expect(press(compare(0, 2), "tab")).toStrictEqual(compare(0, 0));
    expect(press(compare(0, 0), "tab", { shift: true })).toStrictEqual(compare(0, 2));
    expect(press(compare(0, 2), "tab", { shift: true })).toStrictEqual(compare(0, 1));
  });

  it("goes back to the list at the left language on Escape or Backspace", () => {
    expect(press(compare(2, 0, 1), "escape")).toStrictEqual(list(2));
    expect(press(compare(1, 0), "backspace")).toStrictEqual(list(1));
  });

  it("ignores other keys in the comparison", () => {
    expect(press(compare(0, 1, 1), "x")).toStrictEqual(compare(0, 1, 1));
    expect(press(compare(0, 1, 1), "f")).toStrictEqual(compare(0, 1, 1));
  });

  it("toggles the details pane on p without moving the cursor or the files", () => {
    expect(press(compare(0, 1, 1), "p")).toStrictEqual(compare(0, 1, 1, false));
    expect(press(compare(0, 1, 1, false), "p")).toStrictEqual(compare(0, 1, 1));
  });
});

describe("prune notices", () => {
  it("offers a prune only when the evaluation found something to remove", () => {
    expect(hasPruneWork(undefined)).toBeFalsy();
    expect(hasPruneWork({ message: "no config", status: "unavailable" })).toBeFalsy();
    expect(hasPruneWork(ready(0, 0, 0))).toBeFalsy();
    expect(hasPruneWork(ready(0, 1, 0))).toBeTruthy();
    expect(hasPruneWork(ready(1, 0, 0))).toBeTruthy();
  });

  it("describes a failed evaluation by its message", () => {
    expect(unavailableNotice(new Error("bad config"))).toStrictEqual({ message: "bad config", status: "unavailable" });
    expect(unavailableNotice("oops")).toStrictEqual({ message: "oops", status: "unavailable" });
  });
});
