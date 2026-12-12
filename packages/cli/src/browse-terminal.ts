import { emitKeypressEvents } from "node:readline";
import type { Readable, Writable } from "node:stream";

import type { StatsReport } from "@i18n-works/core";

import { NO_COSTS } from "./browse-costs.js";
import type { CostSummary } from "./browse-costs.js";
import { hasPruneWork, NO_INSPECTOR, reduceKey, renderScreen, unavailableNotice } from "./browse-model.js";
import type { BrowseKey, BrowseState, Inspector, Language, PruneNotice, ScreenSize } from "./browse-model.js";
import { colorEnabled, createPaint } from "./browse-style.js";
import type { Paint } from "./browse-style.js";

/** Switches to the alternate screen and hides the cursor, so the terminal is restored on exit. */
const ENTER_SCREEN = "\u001B[?1049h\u001B[?25l";
const LEAVE_SCREEN = "\u001B[?25h\u001B[?1049l";
const CLEAR = "\u001B[H\u001B[2J";

export interface TerminalInput extends Readable {
  isTTY?: boolean;
  setRawMode?: (mode: boolean) => unknown;
}

export interface TerminalOutput extends Writable {
  columns?: number;
  isTTY?: boolean;
  rows?: number;
}

const DEFAULT_SIZE = { height: 24, width: 80 };

/**
 * What the browser shows: the languages, the details inspector, the prune notice, the registry statistics, the recorded
 * costs and a status line.
 */
export interface BrowserData {
  /** Totals of the AI calls recorded in the registry, shown by the costs report. */
  costs: CostSummary;
  inspector: Inspector;
  languages: Language[];
  notice: PruneNotice | undefined;
  /** `undefined` when there is no registry yet. */
  report: StatsReport | undefined;
  /** Outcome of the last translation run, shown in the status line until the next action. */
  status?: string;
}

/** The streams, options and actions that {@link runBrowser} is given. */
interface BrowserIo {
  costs?: CostSummary;
  env?: Record<string, string | undefined>;
  forceTranslate?: () => Promise<BrowserData>;
  input: TerminalInput;
  inspector?: Inspector;
  notice?: PruneNotice;
  output: TerminalOutput;
  prune?: () => Promise<BrowserData>;
  report?: StatsReport | undefined;
  translate?: () => Promise<BrowserData>;
}

/** Everything a browser session keeps between keypresses. */
interface Session {
  /** True while a prune or translation runs, so keys are ignored. */
  busy: boolean;
  data: BrowserData;
  state: BrowseState;
}

function createSession(languages: Language[], io: BrowserIo): Session {
  return {
    busy: false,
    data: {
      costs: io.costs ?? NO_COSTS,
      inspector: io.inspector ?? NO_INSPECTOR,
      languages,
      notice: io.notice,
      report: io.report,
    },
    state: { selected: 0, view: "languages" },
  };
}

const usable = (value: number | undefined, fallback: number): number =>
  value !== undefined && value > 0 ? value : fallback;

/** The output's size, or 80×24 when it reports no size or a zero one (for example a pseudo-terminal before resizing). */
function screenSize(output: TerminalOutput): ScreenSize {
  return {
    height: usable(output.rows, DEFAULT_SIZE.height),
    width: usable(output.columns, DEFAULT_SIZE.width),
  };
}

function drawScreen(session: Session, output: TerminalOutput, sourceLocale: string, paint: Paint): void {
  const { data, state } = session;
  output.write(
    CLEAR +
      renderScreen(
        state,
        data.languages,
        sourceLocale,
        screenSize(output),
        paint,
        data.inspector,
        data.notice,
        data.report,
        data.status,
        data.costs,
      ),
  );
}

/** Shows the languages view again, keeping the selection in range of the (possibly changed) language list. */
function returnToLanguages(session: Session, selected: number): void {
  const last = Math.max(0, session.data.languages.length - 1);
  session.state = { selected: Math.min(selected, last), view: "languages" };
}

async function runPrune(
  session: Session,
  selected: number,
  prune: () => Promise<BrowserData>,
  draw: () => void,
): Promise<void> {
  session.busy = true;
  try {
    session.data = await prune();
  } catch (error) {
    session.data = { ...session.data, notice: unavailableNotice(error) };
  }
  session.busy = false;
  returnToLanguages(session, selected);
  draw();
}

async function runTranslate(
  session: Session,
  selected: number,
  translate: () => Promise<BrowserData>,
  pendingStatus: string,
  draw: () => void,
): Promise<void> {
  session.busy = true;
  session.data = { ...session.data, status: pendingStatus };
  returnToLanguages(session, selected);
  draw();
  try {
    session.data = await translate();
  } catch (error) {
    session.data = {
      ...session.data,
      status: `Translation failed: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
  session.busy = false;
  returnToLanguages(session, selected);
  draw();
}

/** Starts the prune or translation that `key` asks for, if the current view offers one. Returns whether it did. */
function runAction(session: Session, key: BrowseKey, io: BrowserIo, draw: () => void): boolean {
  const { state } = session;
  if (state.view === "prune" && key.name === "y" && io.prune !== undefined) {
    void runPrune(session, state.selected, io.prune, draw);
    return true;
  }
  if (state.view === "force-translate" && key.name === "y" && io.forceTranslate !== undefined) {
    void runTranslate(session, state.selected, io.forceTranslate, "Wiping and re-translating every locale...", draw);
    return true;
  }
  if (state.view === "languages" && key.name === "t" && io.translate !== undefined) {
    void runTranslate(session, state.selected, io.translate, "Translating every locale...", draw);
    return true;
  }
  return false;
}

/**
 * Runs the interactive browser on the given streams and resolves when the user quits. Raw mode is enabled on a TTY
 * input and reset on exit. Each keypress redraws the screen, and so does a terminal resize. Colour follows
 * `colorEnabled` for the output and `env` (`process.env` by default). `inspector` supplies the details pane.
 *
 * When `prune` is given, x offers to prune the catalogue and y runs it. When `translate` is given, t translates every
 * missing message. When `forceTranslate` is given, f asks to confirm wiping all translations except the base language
 * and y runs a full re-translation. Each returns the data to show afterwards, so the browser reloads its languages and
 * notice. If one throws, the notice or status line says why and the data stays as it was.
 */
export function runBrowser(languages: Language[], sourceLocale: string, io: BrowserIo): Promise<void> {
  const { input, output } = io;
  const paint = createPaint(colorEnabled(output.isTTY, io.env ?? process.env));
  return new Promise((resolve) => {
    const session = createSession(languages, io);
    const draw = (): void => drawScreen(session, output, sourceLocale, paint);
    const onKeypress = (_sequence: string | undefined, key: BrowseKey | undefined): void => {
      if (key === undefined || session.busy || runAction(session, key, io, draw)) return;
      const canPrune = io.prune !== undefined && hasPruneWork(session.data.notice);
      const canForceTranslate = io.forceTranslate !== undefined;
      const { data, state } = session;
      const next = reduceKey(state, key, data.languages, sourceLocale, canPrune, data.costs, canForceTranslate);
      if (next === null) {
        input.off("keypress", onKeypress);
        output.off("resize", draw);
        if (input.isTTY === true) input.setRawMode?.(false);
        input.pause();
        output.write(LEAVE_SCREEN);
        resolve();
        return;
      }
      session.state = next;
      draw();
    };

    emitKeypressEvents(input);
    if (input.isTTY === true) input.setRawMode?.(true);
    output.write(ENTER_SCREEN);
    input.on("keypress", onKeypress);
    output.on("resize", draw);
    input.resume();
    draw();
  });
}
