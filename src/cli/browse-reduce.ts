import { costLines, type CostSummary, NO_COSTS } from "./browse-costs.js";
import { comparisonRows, type Language } from "./browse-data.js";
import { clamp } from "./browse-layout.js";

/** A keypress from `node:readline`'s `keypress` event. Only the fields the browser reads are declared. */
export interface BrowseKey {
  name?: string;
  ctrl?: boolean;
  shift?: boolean;
}

/**
 * The screen being shown: the language list, the same list asking to confirm a prune, two languages side by side with
 * the cursor on one row, or the costs report scrolled to a line. `selected` is the language to return to.
 */
export type BrowseState =
  | { view: "languages"; selected: number }
  | { view: "prune"; selected: number }
  | { view: "compare"; left: number; right: number; row: number; preview: boolean }
  | { view: "costs"; selected: number; row: number };

export type CompareState = Extract<BrowseState, { view: "compare" }>;
type CostsState = Extract<BrowseState, { view: "costs" }>;

/** Rows moved by PageUp and PageDown. */
const PAGE_SIZE = 10;
const wrap = (value: number, count: number): number => (value + count) % count;

/**
 * Applies one keypress and returns the next screen, or `null` when the user quits. In the language list, Enter opens
 * the comparison with the source language on the right, or the next language when the selected one is the source, x
 * asks to prune when `canPrune` is set, t translates every locale, and c opens the costs report. The prune question is
 * answered by the browser itself: y runs the prune, and any other key cancels. In the comparison, ←/→ change the left
 * language, Tab and Shift+Tab change the right one, p shows or hides the details pane, and Escape or Backspace go back
 * to the list. In the costs report, the arrow and page keys scroll, and Escape or Backspace go back to the list.
 */
export function reduceKey(
  state: BrowseState,
  key: BrowseKey,
  languages: Language[],
  sourceLocale: string,
  canPrune = false,
  costs: CostSummary = NO_COSTS,
): BrowseState | null {
  if (key.name === "q" || (key.ctrl === true && key.name === "c")) return null;
  if (state.view === "compare") return reduceComparison(state, key, languages);
  if (state.view === "costs") return reduceCosts(state, key, costs);
  if (state.view === "prune") return { view: "languages", selected: state.selected };
  return reduceLanguages(state.selected, key, languages, sourceLocale, canPrune);
}

function reduceLanguages(
  selected: number,
  key: BrowseKey,
  languages: Language[],
  sourceLocale: string,
  canPrune: boolean,
): BrowseState {
  const last = languages.length - 1;
  switch (key.name) {
    case "up":
    case "k":
      return { view: "languages", selected: clamp(selected - 1, 0, last) };
    case "down":
    case "j":
      return { view: "languages", selected: clamp(selected + 1, 0, last) };
    case "return":
    case "enter":
      return last < 0 ? { view: "languages", selected } : openComparison(selected, languages, sourceLocale);
    case "x":
      return canPrune ? { view: "prune", selected } : { view: "languages", selected };
    case "c":
      return { view: "costs", selected, row: 0 };
    default:
      return { view: "languages", selected };
  }
}

function openComparison(selected: number, languages: Language[], sourceLocale: string): CompareState {
  const source = languages.findIndex(({ locale }) => locale === sourceLocale);
  const right = source !== -1 && source !== selected ? source : wrap(selected + 1, languages.length);
  return { view: "compare", left: selected, right, row: 0, preview: true };
}

function lastRow(languages: Language[], left: number, right: number): number {
  return Math.max(0, comparisonRows(languages[left].file, languages[right].file).length - 1);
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
    case "up":
    case "k":
      return moveTo(state.row - 1);
    case "down":
    case "j":
      return moveTo(state.row + 1);
    case "pageup":
      return moveTo(state.row - PAGE_SIZE);
    case "pagedown":
      return moveTo(state.row + PAGE_SIZE);
    case "home":
      return moveTo(0);
    case "end":
      return moveTo(last);
    case "left":
      return selectFiles(wrap(state.left - 1, count), state.right);
    case "right":
      return selectFiles(wrap(state.left + 1, count), state.right);
    case "tab":
      return selectFiles(state.left, wrap(state.right + (key.shift === true ? -1 : 1), count));
    case "p":
      return { ...state, preview: !state.preview };
    case "escape":
    case "backspace":
      return { view: "languages", selected: state.left };
    default:
      return state;
  }
}

/** Scrolls the costs report. Its lines are fixed, so the last line bounds the scroll. */
function reduceCosts(state: CostsState, key: BrowseKey, costs: CostSummary): BrowseState {
  const last = Math.max(0, costLines(costs).length - 1);
  const moveTo = (row: number): CostsState => ({ ...state, row: clamp(row, 0, last) });
  switch (key.name) {
    case "up":
    case "k":
      return moveTo(state.row - 1);
    case "down":
    case "j":
      return moveTo(state.row + 1);
    case "pageup":
      return moveTo(state.row - PAGE_SIZE);
    case "pagedown":
      return moveTo(state.row + PAGE_SIZE);
    case "home":
      return moveTo(0);
    case "end":
      return moveTo(last);
    case "escape":
    case "backspace":
      return { view: "languages", selected: state.selected };
    default:
      return state;
  }
}
