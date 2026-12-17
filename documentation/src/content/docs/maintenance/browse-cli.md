---
title: Browse command
description: Browse translation files side by side in an interactive terminal, read registry stats in CI with --list, and review recorded model costs with the browse command.
icon: window
---

![Interactive terminal view of npx i18n-works browse showing side-by-side translations, message details, and keybindings](../../../assets/i18n-works/browse-cli.jpg)

The `browse` subcommand moves between the translation files in an interactive terminal and shows two languages side by side. A third column, the details pane, describes the selected message: its component, status and first and last seen dates from `registry.json`, the file and line it sits at, and a numbered preview of that line in the source. The pane is hidden when the terminal is narrower than 56 columns, and `p` hides or shows it in the comparison.

`browse` is the default command. `npx i18n-works` and `npx i18n-works --source-locale de` both run it. Run it from the project with `npx i18n-works browse` and the options below.

```sh
cd examples/framework-react
bun run browse                                                   # example app
bun run browse -- --directory .i18n-works --source-locale en
bun run browse -- --directory .i18n-works --list   # print languages, no terminal needed
bun run browse -- --directory .i18n-works --list --json   # stats report for CI
```

| Option            | Default       | Description                                                                                                       |
| ----------------- | ------------- | ----------------------------------------------------------------------------------------------------------------- |
| `--directory`     | `.i18n-works` | Folder to read.                                                                                                   |
| `--source-locale` | `en`          | Language shown on the right when a comparison opens, and marked source. Excluded from the stats.                  |
| `--list`          | off           | Prints the registry totals, each language with its progress and coverage, and exits.                              |
| `--json`          | off           | With `--list`, prints the full stats report as JSON, including the missing, outdated and orphaned IDs per locale. |

## Language list

![Terminal screenshot of npx i18n-works browse language list showing registry totals, component breakdown, start-up prune summary, and per-locale coverage](../../../assets/i18n-works/browse/languages.jpg)

The language list shows, when a `registry.json` exists, the registry totals (entries, active and orphaned, and average coverage across locales) and the active entries per component. Each translated language then shows its coverage of the active entries, with its missing, outdated and orphaned counts. Without a registry the list shows only the translated counts. `--json` without `--list` is ignored.

Keys in the language list: ↑/↓ move, Enter compares the selected language with the source, `x` prunes, `t` translates every locale, `f` force-translates every locale, `c` opens the costs view, `q` quits. `t` translates the missing and stale messages in every locale, as a build does, then shows the changed locales and the first warning in a status line. `f` asks for confirmation, then `y` wipes every translation catalogue except the base (`sourceLocale`) language and re-triggers a full translation of every configured target locale (any other key cancels). Translation runs cannot be cancelled, and keys are ignored until they finish.

![Terminal screenshot of the force-translate confirmation prompt in npx i18n-works browse after pressing f](../../../assets/i18n-works/browse/force-translate.jpg)

When `browse` starts it evaluates what [prune](../prune-cli/) would remove and shows the result above the language list: the orphaned registry entries, the stale catalogue keys and the unconfigured locale files, or "nothing to remove". Nothing is changed by this check. Press `x` to review the same summary, then `y` to prune now or any other key to cancel. Pruning reloads the list. The evaluation is read-only, so it is safe to start `browse` at any time.

## Side-by-side comparison

![Terminal screenshot of npx i18n-works browse side-by-side comparison showing two locales, missing translations, message registry details, and a numbered source code preview](../../../assets/i18n-works/browse/compare.jpg)

Keys in the comparison: ←/→ change the left language, Tab and Shift+Tab change the right one, ↑/↓ move one message, PgUp/PgDn move ten, Home/End jump, Esc or Backspace return to the list, `p` toggles the details pane, `q` quits.

A missing translation shows as `(missing)`.

## Costs view

![Terminal screenshot of the npx i18n-works browse costs view showing total calls, token counts, estimated USD spend per model, and monthly UTC breakdown](../../../assets/i18n-works/browse/costs.jpg)

The costs view (`c`) summarises the calls recorded in the `costs` object of `registry.json`, which needs the `costs` option to be enabled. It shows the totals (calls, input and output tokens, cost), a table per model with its calls, tokens and cost, and a table per month. Months are UTC, taken from the time of each call. A call without a known price still counts toward calls and tokens, and the cost shows as `+N unpriced`. When every call is unpriced, the cost shows as `unknown`. Use ↑/↓ and PgUp/PgDn to scroll, and Esc or Backspace to return to the list. The view is read-only. Without recorded calls it shows a hint to enable the `costs` option.

## Non-interactive output

![Terminal screenshot of npx i18n-works browse --list and --list --json output in a shell session](../../../assets/i18n-works/browse/list-ci.jpg)

The interactive view needs a terminal, so use `--list` in scripts. For scripts, the same figures are available from `listLanguages()` and `stats()` in [i18n-works/cli](../cli/).

## Colours

Output is coloured only when it goes to a terminal. Progress is green when complete, yellow when partial and red when empty, the two column headings are coloured, missing translations are red italic, the cursor row is inverted, and the target line in the details preview is bold yellow. Set `NO_COLOR` (any non-empty value) or `TERM=dumb` to turn colour off.

Installed packages run `npx i18n-works browse` with the same options, or just `npx i18n-works`, since `browse` is the default command.
