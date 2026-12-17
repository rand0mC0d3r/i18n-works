---
title: Command-line tool
description: The i18n-works command-line tool, its prune and browse subcommands, and the programmatic API exported from i18n-works/cli.
icon: laptop
---

The package ships one bin, `i18n-works`, with two subcommands: [prune](../prune-cli/) and [browse](../browse-cli/). Run them from the project with `npx i18n-works <command>` and the options on each page. With no command, `npx i18n-works` runs `browse`, and so does `npx i18n-works --source-locale de`, which gives options without a command.

The same functions are exported from `i18n-works/cli` for scripts and tooling. They take the options as an object, return data, and never read `process.argv`, set `process.exitCode`, or print on their own:

```ts
import { listLanguages, prune, stats, translate } from "i18n-works/cli";

const result = await prune({ root: process.cwd(), retentionMinutes: 0 });
const { report } = await stats({ root: process.cwd() });
const { languages } = await listLanguages({ root: process.cwd() });
const { changedLocales, warnings } = await translate({ root: process.cwd() });
const forced = await translate({ force: true, root: process.cwd() });
```

`prune` returns the removed entries, the catalogue keys removed per file and the removed locale files. `stats` returns the `StatsReport` (or `undefined` when there is no registry), the same figures that `browse` shows in its language list. `translate` translates every missing or stale message in every locale, the same way a build does, and returns the locales whose text changed and any warnings. Pass `force: true` to wipe every translation catalogue except the base (`sourceLocale`) language and re-trigger a full translation of all configured target locales. A locale whose provider call fails rejects after the locales that finished are written. `browse` needs an interactive terminal, so use `listLanguages`, `stats` or `translate` for scripts.
