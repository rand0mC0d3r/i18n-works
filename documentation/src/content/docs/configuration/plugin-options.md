---
title: Plugin options
description: Every option in i18n-works.config.js, with its type, default and meaning.
icon: list-format
---

![Overview of i18n-works.config.js options grouped by locales and delivery, files and storage, providers and tone, and checks and logs](../../../assets/i18n-works/plugin-options.jpg)

Every option is set in `i18n-works.config.js`. `i18nWorks()` takes no arguments. Passing an object to it throws an error that says to move the options to the config file. The esbuild, Rollup, webpack, rspack, Bun, Parcel 2 and Turbopack plugins (`@i18n-works/bundler-esbuild`, `@i18n-works/bundler-rollup`, `@i18n-works/bundler-webpack`, `@i18n-works/bundler-rspack`, `@i18n-works/bundler-bun`, `@i18n-works/bundler-parcel` and `@i18n-works/bundler-turbopack`) read the same file, and their `i18nWorks()` also takes no arguments.

If you upgrade from a version that took options in `vite.config.ts` (`i18nWorks({...})`), move that object into `i18n-works.config.js` as its default export and call `i18nWorks()` with no arguments.

| Option                   | Type                                                                            | Default                                         | Description                                                                                                                                                                                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `locales`                | `string[]`                                                                      | _required_                                      | Locales the app ships, for example `["en", "de", "fr"]`. The source locale is never translated, so including it is harmless.                                                                                                                                                        |
| `sourceLocale`           | `string`                                                                        | `"en"`                                          | Language the `t()` strings are written in. Used as the fallback when a translation is missing.                                                                                                                                                                                      |
| `delivery`               | `"build" \| "runtime"`                                                          | `"build"`                                       | `build` compiles one locale per build. `runtime` ships every catalogue and switches locale in the browser with `setLocale()`.                                                                                                                                                       |
| `locale`                 | `string`                                                                        | `sourceLocale`                                  | Locale to compile in `build` delivery. Also read from `I18N_WORKS_LOCALE`; the option wins when both are set.                                                                                                                                                                       |
| `include`                | `string[]`                                                                      | `["src/**/*.{tsx,jsx,ts,js,svelte,vue,astro}"]` | Glob patterns of source files to scan, relative to the Vite root.                                                                                                                                                                                                                   |
| `exclude`                | `string[]`                                                                      | `["**/*.test.*", "**/node_modules/**"]`         | Glob patterns of files to skip, relative to the Vite root.                                                                                                                                                                                                                          |
| `directory`              | `string`                                                                        | `".i18n-works"`                                 | Folder for `registry.json` and `locales/`, relative to the Vite root.                                                                                                                                                                                                               |
| `provider`               | `TranslationProvider \| { primary?, [name]: TranslationProvider \| undefined }` | `undefined`                                     | Translates missing and changed messages. One provider, or named providers with a `primary`. Without one, untranslated messages show the source text.                                                                                                                                |
| `failOnMissingProvider`  | `boolean`                                                                       | `false`                                         | When `true`, the build fails if a locale has untranslated messages and no `provider` is set.                                                                                                                                                                                        |
| `onAmbiguous`            | `"warn" \| "error"`                                                             | `"warn"`                                        | What to do when duplicated identical texts change their occurrence count, so their IDs may have moved. `"error"` fails the build.                                                                                                                                                   |
| `orphanRetentionMinutes` | `number`                                                                        | `43200` (30 days)                               | Minutes an orphaned message is kept before deletion. `0` deletes on the next build; `Infinity` keeps forever.                                                                                                                                                                       |
| `localeConcurrency`      | `number`                                                                        | `2`                                             | Integer number of locales translated at the same time. Values below 1 are raised to 1, and fractions are rounded down; invalid or infinite values become 1.                                                                                                                         |
| `debug`                  | `boolean`                                                                       | `false`                                         | Logs each message sent to the provider, each translation received, and each removed orphan, with timestamps. See [Debugging](../../debugging/).                                                                                                                                     |
| `costs`                  | `boolean`                                                                       | `false`                                         | Logs each AI request that produced translations and stores it in `costs` in `registry.json`: time, message IDs, model, tokens and estimated cost. See [Debugging](../../debugging/).                                                                                                |
| `validation`             | `boolean`                                                                       | `false`                                         | Rejects AI translations that are the source text unchanged in another language, or far outside the source's length, and flags translations shared by different messages. Placeholder, ICU and empty checks always run, and rejected messages are requested again on the next build. |
| `instructions`           | `string`                                                                        | `undefined`                                     | Project-wide guidance appended to every built-in translation prompt. Use it for tone, terminology, audience or brand rules.                                                                                                                                                         |
| `guidance`               | `string`                                                                        | `undefined`                                     | Alias for `instructions`. When both are set, both blocks are included.                                                                                                                                                                                                              |

## Maximal configuration

Every option accepted in `i18n-works.config.js`, with defaults marked in comments. Options that have a default value are shown with that default; options whose default is `undefined` (`provider`, `instructions`, `guidance`) are shown with example values.

```js title="i18n-works.config.js"
import { hosted, HostedService, local, LocalService } from "i18n-works";

/** @type {import("i18n-works").I18nWorksOptions} */
export default {
  // Locales and delivery
  locales: ["en", "de", "fr"], // required
  sourceLocale: "en", // default: "en"
  delivery: "build", // default: "build" ("build" | "runtime")
  locale: process.env.I18N_WORKS_LOCALE || undefined, // default: sourceLocale (reads I18N_WORKS_LOCALE when unset; used when delivery is "build")

  // Files and storage
  include: ["src/**/*.{tsx,jsx,ts,js,svelte,vue,astro}"], // default
  exclude: ["**/*.test.*", "**/node_modules/**"], // default
  directory: ".i18n-works", // default: ".i18n-works"

  // Providers and tone
  provider: {
    // default: undefined (no provider; untranslated messages fall back to sourceLocale)
    primary: process.env.PRIMARY_PROVIDER || undefined, // default: undefined (declaration order)
    anthropic: hosted(HostedService.Anthropic, process.env.ANTHROPIC_API_KEY, "claude-haiku-5-5"),
    openai: hosted(HostedService.OpenAI, process.env.OPENAI_API_KEY, "gpt-4.1-mini"),
    ollama: local(LocalService.Ollama, process.env.OLLAMA_MODEL, process.env.OLLAMA_BASE_URL),
  },
  instructions: "Use formal address and keep button labels concise.", // default: undefined
  guidance: "Never translate the brand name Acme.", // default: undefined (alias for instructions; both are included if set)

  // Checks, concurrency and logs
  failOnMissingProvider: false, // default: false
  onAmbiguous: "warn", // default: "warn" ("warn" | "error")
  orphanRetentionMinutes: 43200, // default: 43200 (30 days; 0 deletes next build, Infinity keeps forever)
  localeConcurrency: 2, // default: 2 (integer >= 1)
  validation: false, // default: false
  debug: false, // default: false
  costs: false, // default: false
};
```

For a maximal file that also expands every provider class option and its defaults, see [Maximal configuration](../examples/#maximal-configuration) and [Built-in provider options](../../providers/provider-options/).

## Translation checks

Every AI translation is checked before it is stored. A translation that fails a check is rejected, so the message shows the source text, and it is requested again on the next build. The build reports the rejections by reason:

```text
i18n-works: de translations were rejected: missing {username} (2), length out of range (1). They will be requested again on the next build.
```

These checks always run:

- **Placeholders:** every `{name}` in the source must be in the translation, and the translation must not add placeholders that the source does not have.
- **ICU:** every translation must parse as ICU MessageFormat. Arguments inside plural and select branches count as placeholders too.
- **Empty output:** a blank translation is rejected.
- **Auto-plural:** a `tt()` translation must contain plural branches.

Set `validation: true` to add these checks:

- **Source text left as is:** a translation that matches the source in a different language is rejected. This applies when the source has at least 4 letters. Brand names and single words that are the same in both languages can be rejected too, so turn this option on only when you want the check.
- **Suspicious length:** sources of at least 10 characters are checked. A translation more than 3 times as long as the source, or under 1/6 of its length, is rejected.
- **Shared translations:** when messages with different sources receive the same text, the build warns with the count. These are flagged and not rejected, because some shared translations are correct.

```js
import { hosted, HostedService } from "i18n-works";
// i18n-works.config.js
import { loadEnv } from "vite";

export default ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    locales: ["en", "de", "fr"],
    sourceLocale: "en",
    provider: { openai: hosted(HostedService.OpenAI, env.OPENAI_API_KEY) },
    validation: true,
  };
};
```

Placeholder examples are in [Placeholders and validation](../../how-it-works/writing-strings/#placeholders-and-validation).

To pick the `locales` list from ready-made groups such as `EUROPE` or `ASIA`, see [Locale groups](../../guides/locale-groups/).
