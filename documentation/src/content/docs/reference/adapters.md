---
title: Adapters
description: Every translation provider, source adapter, bundler adapter, framework platform, CMS integration, delivery mode and planned or unsupported target in i18n-works, in one list.
icon: puzzle
---

This page lists everything i18n-works can plug into, in one place. Each section names the source it was checked against. For the versions tested, see [Framework support](../framework-support/).

## Translation providers

Providers translate new or changed messages. They are configured in the plugin options. See [Choosing a provider](../../providers/choosing-a-provider/) for the key variables and base URLs.

**Native APIs**

- Anthropic (`AnthropicProvider`, `ANTHROPIC_API_KEY`)
- Gemini (`GeminiProvider`, `GEMINI_API_KEY`)

**Hosted, OpenAI-compatible** (`OpenAICompatibleProvider`)

- OpenAI, Mistral, Groq, DeepSeek, OpenRouter, xAI, Cerebras, Perplexity, Together AI, Fireworks AI, Hugging Face, DeepInfra, SambaNova, Moonshot (Kimi)

**Local, no key** (`OpenAICompatibleProvider`, enabled by the name of the model you have loaded)

- Ollama, LM Studio, llama.cpp `llama-server`, vLLM, LocalAI, Docker Model Runner

The hosted services other than OpenAI, and the local runtimes, were checked against their documentation and with stubbed HTTP responses only. See [Choosing a provider](../../providers/choosing-a-provider/).

**Other**

- Custom providers: any object with a `translate` method. See [Custom providers](../../providers/custom-providers/).
- Fallback: several providers combined in one named map. See [Multiple providers](../../providers/multiple-providers/).

Source: [presets.ts](https://github.com/rand0mC0d3r/i18n-works/blob/main/packages/providers/src/presets.ts) and [fallback.ts](https://github.com/rand0mC0d3r/i18n-works/blob/main/packages/providers/src/fallback.ts).

## Source adapters

A source adapter parses a single-file format into the regions that hold JavaScript. Plain `.js`, `.jsx`, `.ts` and `.tsx` files need no adapter.

| Adapter  | Extensions                                                     | Optional peer dependency       | Package                        | Loading mode            |
| -------- | -------------------------------------------------------------- | ------------------------------ | ------------------------------ | ----------------------- |
| Svelte   | `.svelte`                                                      | `svelte` `>=5.0.0`             | `@i18n-works/framework-svelte` | Optional, auto-detected |
| Vue      | `.vue`                                                         | `vue` `>=3.0.0`                | `@i18n-works/framework-vue`    | Optional, auto-detected |
| Astro    | `.astro`                                                       | `@astrojs/compiler` `>=2.4.0`  | `@i18n-works/framework-astro`  | Optional, auto-detected |
| AnalogJS | `.ts`, `.mts`, `.cts` (plus inline/external Angular templates) | `@angular/compiler` `>=19.0.0` | `@i18n-works/framework-analog` | Used via Vite plugin    |

Install the adapter package only in projects that use that framework; `@i18n-works/unplugin` loads it automatically when it parses a matching file that imports `virtual:i18n-works`. Your own tool can also pass adapters directly to `extractMessages` through `@i18n-works/compiler`. See [Packages](../packages/).

Source: [adapter.ts](https://github.com/rand0mC0d3r/i18n-works/blob/main/packages/compiler/src/adapter.ts) and [adapters.ts](https://github.com/rand0mC0d3r/i18n-works/blob/main/packages/unplugin/src/adapters.ts).

## Bundler adapters

| Bundler   | Package                                         | Peer dependency          | Status                                                     |
| --------- | ----------------------------------------------- | ------------------------ | ---------------------------------------------------------- |
| Vite      | `i18n-works/vite` or `@i18n-works/bundler-vite` | `vite` `>=4.4.0`         | Supported, tested 4.4 to 8.x                               |
| esbuild   | `@i18n-works/bundler-esbuild`                   | `esbuild` `>=0.17.0`     | Supported                                                  |
| Rollup    | `@i18n-works/bundler-rollup`                    | `rollup` `>=4.0.0`       | Supported, tested against 4.71                             |
| webpack   | `@i18n-works/bundler-webpack`                   | `webpack` `>=5.61.0`     | Supported, tested against 5.113                            |
| rspack    | `@i18n-works/bundler-rspack`                    | `@rspack/core` `>=2.0.0` | Supported, tested against 2.3.7                            |
| Bun       | `@i18n-works/bundler-bun`                       | `bun` `>=1.2.22`         | Supported                                                  |
| Parcel 2  | `@i18n-works/bundler-parcel`                    | `@parcel/core` `>=2.9.0` | Supported, tested against 2.16.4                           |
| Turbopack | `@i18n-works/bundler-turbopack`                 | `next` `>=15.3.0`        | Supported, tested against 16.5.2                           |
| Next.js   | `@i18n-works/framework-next`                    | `next` `>=15.0.0`        | Supported with webpack (see Turbopack above for Turbopack) |

`@i18n-works/unplugin` holds the bundler-neutral build logic that the bundler plugins share. `@i18n-works/core` holds shared catalogues and types, `@i18n-works/compiler` holds source extraction and transforms, and `@i18n-works/providers` holds AI providers. See [Packages](../packages/).

## Framework platforms

Svelte, Vue, Astro and AnalogJS use source/template adapters, and Next.js uses its webpack configuration adapter. The other platforms use ordinary JavaScript or TypeScript files with no extra adapter. The Build and Runtime columns are the latest tested versions. See [Framework support](../framework-support/) for the full version tables.

| Platform         | Source files                 | Extra adapter                  | Build             | Runtime               |
| ---------------- | ---------------------------- | ------------------------------ | ----------------- | --------------------- |
| React            | `.tsx`, `.jsx`, `.ts`, `.js` | None                           | Passes            | Builds (minimal only) |
| Next.js          | `.tsx`, `.jsx`, `.ts`, `.js` | `withI18nWorks`                | Adapter available | Not verified          |
| Preact           | `.tsx`, `.jsx`, `.ts`, `.js` | None                           | Passes            | Builds                |
| Solid            | `.tsx`, `.jsx`, `.ts`, `.js` | None                           | Passes            | Builds                |
| Svelte           | `.svelte` and JavaScript     | `svelteAdapter`                | Passes            | Builds                |
| Vue              | `.vue` and JavaScript        | `vueAdapter`                   | Passes            | Builds                |
| Astro            | `.astro`                     | `astroAdapter`                 | Passes            | Not verified          |
| AnalogJS         | `.ts` and Angular templates  | `@i18n-works/framework-analog` | Passes            | Builds                |
| TanStack Start   | JavaScript and TypeScript    | None                           | Passes            | Builds                |
| React Router 8   | JavaScript and TypeScript    | None                           | Passes            | Builds                |
| Lit              | JavaScript and TypeScript    | None                           | Passes            | Builds                |
| Web Components   | JavaScript and TypeScript    | None                           | Passes            | Builds                |
| Plain TypeScript | JavaScript and TypeScript    | None                           | Passes            | Builds                |

`oxc-parser` parses JavaScript and TypeScript directly inside `@i18n-works/compiler`, with no `rolldown` peer dependency required.

## CMS integrations

| CMS       | Package                     | Runtime dependency | Notes                                                                                           |
| --------- | --------------------------- | ------------------ | ----------------------------------------------------------------------------------------------- |
| WordPress | `@i18n-works/cms-wordpress` | None               | Framework-neutral REST client for WordPress posts, pages and custom endpoints. No PHP required. |

See [Install with WordPress REST](../../getting-started/installation/cms-wordpress/) and the [WordPress REST API guide](../../guides/wordpress-rest/).

## Delivery modes and tools

- **Build delivery (default).** One bundle per locale, with the text baked in. Choose the locale with the `locale` option or `I18N_WORKS_LOCALE`. An unknown locale fails the build. See [Delivery modes](../../guides/delivery-modes/).
- **Runtime delivery.** Each `t()` becomes a `lookup` call, catalogues load on demand, and the locale is switched with `setLocale()` from `virtual:i18n-works`. See [Delivery modes](../../guides/delivery-modes/) and [Runtime locale switcher](../../guides/runtime-locale-switcher/).
- **Module-level translations.** Top-level `t()` calls store the locale under the `localStorage` key `i18n-works:locale`, and `setLocale()` reloads the page. See [Delivery modes](../../guides/delivery-modes/#module-level-translations).
- **CI builds per locale.** A build matrix that runs one locale per job. See [CI builds](../../guides/ci-builds/).
- **Dev server.** See [Dev server](../../how-it-works/dev-server/).
- **`i18n-works` CLI.** The `translate`, `prune`, `stats` and `browse` commands. See [CLI](../../maintenance/cli/), [Prune command](../../maintenance/prune-cli/) and [Browse command](../../maintenance/browse-cli/).

Source: [delivery-modes.md](https://github.com/rand0mC0d3r/i18n-works/blob/main/documentation/src/content/docs/guides/delivery-modes.md) and the [CLI](https://github.com/rand0mC0d3r/i18n-works/tree/main/packages/cli/src) sources.

## Planned or unsupported

These are documented as unsupported or untested. The repository has no roadmap, so this list reflects only what the docs state. See [Known limitations](../known-limitations/).

- **Qwik.** Not tested.
- **Astro runtime delivery.** Needs a client island, which has not been built.
- **Server-side runtime switching.** Not tested.
- **Two frameworks in one project.** Not tested.
- **Minimal versions** of AnalogJS, TanStack Start, React Router 8, Lit, Web Components and plain TypeScript. Only the latest versions are tested.
- **Extraction beyond `t()`.** JSX text and attributes, template literals, Markdown and rich-text components are not extracted.
- **Output formats.** `.po` and XLIFF catalogues are not produced. See [Comparison](../comparison/).
- **Custom source adapters in the Vite plugin.** The plugin has no option to add them. See [Packages](../packages/).

## Compared, not integrated

[Comparison](../comparison/) covers these libraries. They have no adapter in i18n-works: i18next, react-intl, vue-i18n, Lingui, next-intl and Paraglide JS.
