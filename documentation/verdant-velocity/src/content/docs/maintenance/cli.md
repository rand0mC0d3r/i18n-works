---
title: Command-line tool
description: The vite-i18n prune and browse commands, and the programmatic API exported from i18n-works/cli.
---

The package ships one bin, `vite-i18n`, with two subcommands: `prune` and `browse`. Run them from the project with `npx vite-i18n <command>` and the options listed below. With no command, `npx vite-i18n` runs `browse`, and so does `npx vite-i18n --source-locale de`, which gives options without a command.

The same functions are exported from `i18n-works/cli` for scripts and tooling. They take the options as an object, return data, and never read `process.argv`, set `process.exitCode`, or print on their own:

```ts
import { listLanguages, prune, stats, translate } from "i18n-works/cli";

const result = await prune({ root: process.cwd(), retentionMinutes: 0 });
const { report } = await stats({ root: process.cwd() });
const { languages } = await listLanguages({ root: process.cwd() });
const { changedLocales, warnings } = await translate({ root: process.cwd() });
```

`prune` returns the removed entries, the catalogue keys removed per file and the removed locale files. `stats` returns the `StatsReport` (or `undefined` when there is no registry), the same figures that `browse` shows in its language list. `translate` translates every missing or stale message in every locale, the same way a build does, and returns the locales whose text changed and any warnings. A locale whose provider call fails rejects after the locales that finished are written. `browse` needs an interactive terminal, so use `listLanguages`, `stats` or `translate` for scripts.

## Prune CLI

Prunes orphans without running a build.

```sh
cd example
bun run prune                                  # example app, --retention-minutes 0
bun run prune -- --retention-minutes 1440 --debug
```

| Option                | Default           | Description                                                                              |
| --------------------- | ----------------- | ---------------------------------------------------------------------------------------- |
| `--root`              | current directory | Vite root. `vite-i18n.config.js` is read from here, and `--directory` is relative to it. |
| `--directory`         | `.i18n-works`     | Relative to `--root`.                                                                    |
| `--retention-minutes` | `43200` (30 days) | Same meaning as the plugin option.                                                       |
| `--debug`             | off               | Prints each removed entry, locale file and key, with its source text and last-seen time. |

- In `example/`, `bun run prune` runs the CLI on the example app's `.i18n-works/` with `--retention-minutes 0`, so every orphan is removed.
- The CLI also removes any key from the `messages` and `sources` maps of `locales/*.json` that is no longer an active registry entry, so the catalogues match the registry.
- The CLI deletes every `locales/*.json` file whose locale is not in the configuration: the `sourceLocale` (default `en`) and the `locales` list in `vite-i18n.config.js`. For example, removing `"ro"` from `locales` deletes `locales/ro.json` on the next prune.
- The configuration must load. If `vite-i18n.config.js` is missing or invalid, the CLI reports the error and changes nothing.
- If no registry exists at that path, the CLI says so and changes nothing.
- Installed packages run `npx vite-i18n prune` with the same options.

## Browse CLI

Moves between the translation files in an interactive terminal and shows two languages side by side. A third column, the details pane, describes the selected message: its component, status and first and last seen dates from `registry.json`, the file and line it sits at, and a numbered preview of that line in the source. The pane is hidden when the terminal is narrower than 56 columns, and `p` hides or shows it in the comparison.

```sh
cd example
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

The language list shows, when a `registry.json` exists, the registry totals (entries, active and orphaned, and average coverage across locales) and the active entries per component. Each translated language then shows its coverage of the active entries, with its missing, outdated and orphaned counts. Without a registry the list shows only the translated counts. `--json` without `--list` is ignored.

Keys in the language list: ↑/↓ move, Enter compares the selected language with the source, `x` prunes, `t` translates every locale, `c` opens the costs view, `q` quits. `t` translates the missing and stale messages in every locale, as a build does, then shows the changed locales and the first warning in a status line. The run cannot be cancelled, and keys are ignored until it finishes.

When `browse` starts it evaluates what `prune` would remove and shows the result above the language list: the orphaned registry entries, the stale catalogue keys and the unconfigured locale files, or "nothing to remove". Nothing is changed by this check. Press `x` to review the same summary, then `y` to prune now or any other key to cancel. Pruning reloads the list. The evaluation is read-only, so it is safe to start `browse` at any time.

The costs view (`c`) summarises the calls recorded in the `costs` object of `registry.json`, which needs the `costs` option to be enabled. It shows the totals (calls, input and output tokens, cost), a table per model with its calls, tokens and cost, and a table per month. Months are UTC, taken from the time of each call. A call without a known price still counts toward calls and tokens, and the cost shows as `+N unpriced`. When every call is unpriced, the cost shows as `unknown`. Use ↑/↓ and PgUp/PgDn to scroll, and Esc or Backspace to return to the list. The view is read-only. Without recorded calls it shows a hint to enable the `costs` option.

Keys in the comparison: ←/→ change the left language, Tab and Shift+Tab change the right one, ↑/↓ move one message, PgUp/PgDn move ten, Home/End jump, Esc or Backspace return to the list, `p` toggles the details pane, `q` quits.

A missing translation shows as `(missing)`. The interactive view needs a terminal, so use `--list` in scripts.

Output is coloured only when it goes to a terminal. Progress is green when complete, yellow when partial and red when empty, the two column headings are coloured, missing translations are red italic, the cursor row is inverted, and the target line in the details preview is bold yellow. Set `NO_COLOR` (any non-empty value) or `TERM=dumb` to turn colour off.

Installed packages run `npx vite-i18n browse` with the same options, or just `npx vite-i18n`, since `browse` is the default command.
