---
title: Prune command
description: Remove orphaned registry entries, stale catalogue keys and unconfigured locale files with i18n-works prune, without running a build.
icon: approve-check
---

The `prune` subcommand removes orphans without running a build. Run it from the project with `npx i18n-works prune` and the options below. The same behaviour is available from code as `prune()` in [i18n-works/cli](../cli/).

```sh
cd examples/framework-react                       # example app
npx i18n-works prune --retention-minutes 1440 --debug
```

| Option                | Default           | Description                                                                                  |
| --------------------- | ----------------- | -------------------------------------------------------------------------------------------- |
| `--root`              | current directory | Project root. `i18n-works.config.js` is read from here, and `--directory` is relative to it. |
| `--directory`         | `.i18n-works`     | Relative to `--root`.                                                                        |
| `--retention-minutes` | `43200` (30 days) | Same meaning as the plugin option.                                                           |
| `--debug`             | off               | Prints each removed entry, locale file and key, with its source text and last-seen time.     |

- In `examples/framework-react/`, `npx i18n-works prune --retention-minutes 0` runs the CLI on the example app's `.i18n-works/`, so every orphan is removed.
- The CLI also removes any key from the `messages` and `sources` maps of `locales/*.json` that is no longer an active registry entry, so the catalogues match the registry.
- The CLI deletes every `locales/*.json` file whose locale is not in the configuration: the `sourceLocale` (default `en`) and the `locales` list in `i18n-works.config.js`. For example, removing `"ro"` from `locales` deletes `locales/ro.json` on the next prune.
- The configuration must load. If `i18n-works.config.js` is missing or invalid, the CLI reports the error and changes nothing.
- If no registry exists at that path, the CLI says so and changes nothing.
- Installed packages run `npx i18n-works prune` with the same options.

The [browse command](../browse-cli/) shows the same evaluation before you confirm a prune from its language list.
