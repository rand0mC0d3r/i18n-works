import { costLines, NO_COSTS } from "./browse-costs.js";
import type { CostSummary } from "./browse-costs.js";
import { comparisonRows } from "./browse-data.js";
import type { Language } from "./browse-data.js";
import { clamp } from "./browse-layout.js";

/** A keypress from `node:readline`'s `keypress` event. Only the fields the browser reads are declared. */
export interface BrowseKey {
  ctrl?: boolean;
  name?: string;
  shift?: boolean;
}

/**
 * The screen being shown: the language list, the same list asking to confirm a prune or force translate, two languages
 * side by side with the cursor on one row, or the costs report scrolled to a line. `selected` is the language to return
 * to.
 */
export type BrowseState =
  | { left: number; preview: boolean; right: number; row: number; view: "compare" }
  | { row: number; selected: number; view: "costs" }
  | { selected: number; view: "force-translate" }
  | { selected: number; view: "languages" }
  | { selected: number; view: "prune" };

export type CompareState = Extract<BrowseState, { view: "compare" }>;
type CostsState = Extract<BrowseState, { view: "costs" }>;

/** Rows moved by PageUp and PageDown. */
const PAGE_SIZE = 10;
const wrap = (value: number, count: number): number => (value + count) % count;

function lastRow(languages: Language[], left: number, right: number): number {
  return Math.max(0, comparisonRows(languages[left].file, languages[right].file).length - 1);
}

function openComparison(selected: number, languages: Language[], sourceLocale: string): CompareState {
  const source = languages.findIndex(({ locale }) => locale === sourceLocale);
  const right = source !== -1 && source !== selected ? source : wrap(selected + 1, languages.length);
  return { left: selected, preview: true, right, row: 0, view: "compare" };
}

function reduceComparison(state: CompareState, key: BrowseKey, languages: Language[]): BrowseState {
  const count = languages.length;
  const last = lastRow(languages, state.left, state.right);
  const moveTo = (row: number): CompareState => ({ ...state, row: clamp(row, 0, last) });
  const selectFiles = (left: number, right: number): CompareState => ({
    ...state,
    left,
    right,
    row: clamp(state.row, 0, lastRow(languages, left, right)),
  });
  switch (key.name) {
    case "backspace":
    case "escape":
      return { selected: state.left, view: "languages" };
    case "down":
    case "j":
      return moveTo(state.row + 1);
    case "end":
      return moveTo(last);
    case "home":
      return moveTo(0);
    case "k":
    case "up":
      return moveTo(state.row - 1);
    case "left":
      return selectFiles(wrap(state.left - 1, count), state.right);
    case "p":
      return { ...state, preview: !state.preview };
    case "pagedown":
      return moveTo(state.row + PAGE_SIZE);
    case "pageup":
      return moveTo(state.row - PAGE_SIZE);
    case "right":
      return selectFiles(wrap(state.left + 1, count), state.right);
    case "tab":
      return selectFiles(state.left, wrap(state.right + (key.shift === true ? -1 : 1), count));
    default:
      return state;
  }
}

/** Scrolls the costs report. Its lines are fixed, so the last line bounds the scroll. */
function reduceCosts(state: CostsState, key: BrowseKey, costs: CostSummary): BrowseState {
  const last = Math.max(0, costLines(costs).length - 1);
  const moveTo = (row: number): CostsState => ({ ...state, row: clamp(row, 0, last) });
  switch (key.name) {
    case "backspace":
    case "escape":
      return { selected: state.selected, view: "languages" };
    case "down":
    case "j":
      return moveTo(state.row + 1);
    case "end":
      return moveTo(last);
    case "home":
      return moveTo(0);
    case "k":
    case "up":
      return moveTo(state.row - 1);
    case "pagedown":
      return moveTo(state.row + PAGE_SIZE);
    case "pageup":
      return moveTo(state.row - PAGE_SIZE);
    default:
      return state;
  }
}

function reduceLanguages(
  selected: number,
  key: BrowseKey,
  languages: Language[],
  sourceLocale: string,
  canPrune: boolean,
  canForceTranslate: boolean,
): BrowseState {
  const last = languages.length - 1;
  switch (key.name) {
    case "c":
      return { row: 0, selected, view: "costs" };
    case "down":
    case "j":
      return { selected: clamp(selected + 1, 0, last), view: "languages" };
    case "enter":
    case "return":
      return last < 0 ? { selected, view: "languages" } : openComparison(selected, languages, sourceLocale);
    case "f":
      return canForceTranslate ? { selected, view: "force-translate" } : { selected, view: "languages" };
    case "k":
    case "up":
      return { selected: clamp(selected - 1, 0, last), view: "languages" };
    case "x":
      return canPrune ? { selected, view: "prune" } : { selected, view: "languages" };
    default:
      return { selected, view: "languages" };
  }
}

/**
 * Applies one keypress and returns the next screen, or `null` when the user quits. In the language list, Enter opens
 * the comparison with the source language on the right, or the next language when the selected one is the source, x
 * asks to prune when `canPrune` is set, t translates every locale, f asks to force translate when `canForceTranslate`
 * is set, and c opens the costs report. The prune and force-translate questions are answered by the browser itself: y
 * runs the action, and any other key cancels. In the comparison, ←/→ change the left language, Tab and Shift+Tab change
 * the right one, p shows or hides the details pane, and Escape or Backspace go back to the list. In the costs report,
 * the arrow and page keys scroll, and Escape or Backspace go back to the list.
 */
export function reduceKey(
  state: BrowseState,
  key: BrowseKey,
  languages: Language[],
  sourceLocale: string,
  canPrune = false,
  costs: CostSummary = NO_COSTS,
  canForceTranslate = false,
): BrowseState | null {
  if (key.name === "q" || (key.ctrl === true && key.name === "c")) return null;
  if (state.view === "compare") return reduceComparison(state, key, languages);
  if (state.view === "costs") return reduceCosts(state, key, costs);
  if (state.view === "force-translate" || state.view === "prune") {
    return { selected: state.selected, view: "languages" };
  }
  return reduceLanguages(state.selected, key, languages, sourceLocale, canPrune, canForceTranslate);
}
