---
title: Installation
description: Install i18n-works in a React, Solid, Svelte or Astro project with Vite, add your API key, configure Vite and commit the generated files.
---

## 1. Install the package

In your Vite project (React, Solid, Svelte or Astro):

```sh
npm install -D i18n-works
```

Equivalent commands: `bun add -D`, `pnpm add -D`, or `yarn add -D`, with the same package name.

- Requires **Vite 8.0 or later** (peer dependency) and **Node.js 26** (tested on 26.7.0).
- Keep your framework's Vite plugin in the config: `@vitejs/plugin-react` for React, `vite-plugin-solid` for Solid, `@sveltejs/vite-plugin-svelte` for Svelte. Astro takes Vite plugins through `astro.config`.
- Svelte and Astro files need their compiler to be installed too: `npm install -D svelte` (5.46.4 or later is tested) or `npm install -D @astrojs/compiler`. These are optional peer dependencies, and the plugin reports which one is missing when it parses a file that needs it. Astro 7 does not install `@astrojs/compiler` itself, so add it to your project.

See [Framework support](../../reference/framework-support/) for the versions tested, the combinations that are not covered, and the examples.

## 2. Add your API key

Put the key in `.env.local` and keep that file out of git:

| Provider                            | Variable                                                        |
| ----------------------------------- | --------------------------------------------------------------- |
| OpenAI or any OpenAI-compatible API | `OPENAI_API_KEY`                                                |
| Anthropic (Claude)                  | `ANTHROPIC_API_KEY`                                             |
| Gemini                              | `GEMINI_API_KEY`                                                |
| Other services                      | See [Choosing a provider](../../providers/choosing-a-provider/) |

## 3. Configure Vite

All plugin options go in a `vite-i18n.config.js` file next to `vite.config.ts`. `vite.config.ts` only calls `i18nWorks()`, with no arguments. The config file can export an object, or a function that receives `{ mode }` and returns one. `loadEnv` reads `.env.local` for the config file:

```js
// vite-i18n.config.js
import { AnthropicProvider, OpenAICompatibleProvider } from "i18n-works";
import { loadEnv } from "vite";

export default ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    locales: ["en", "de", "fr"],
    sourceLocale: "en",
    provider: {
      primary: "anthropic",
      anthropic: new AnthropicProvider({
        apiKey: env.ANTHROPIC_API_KEY,
        model: "claude-haiku-5-5",
      }),
      openai: new OpenAICompatibleProvider({
        apiKey: env.OPENAI_API_KEY,
        model: "gpt-4.1-mini",
      }),
    },
  };
};
```

```ts
// vite.config.ts
import react from "@vitejs/plugin-react";
import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks(), react()], // keep i18nWorks before the framework plugin
});
```

For Svelte, use `svelte()` from `@sveltejs/vite-plugin-svelte` in the same array. For Solid, use `solid()` from `vite-plugin-solid`. For Astro, put the plugin in `astro.config.mjs` as `vite: { plugins: [i18nWorks()] }`.

If `vite-i18n.config.js` is missing or invalid, the build stops with a message that says what to add or fix. Unknown option names are rejected, so a typo such as `provder` for `provider` shows up immediately.

See [Plugin options](../../configuration/plugin-options/) for every option.

## 4. Commit the generated files

The build writes `.i18n-works/` (registry and catalogues). Commit it so existing translations are reused instead of requested again. ✅

Then wrap user-facing strings in `t()`:

```tsx
import { t } from "virtual:i18n-works";

<button title={t("Save the current document")}>{t("Save")}</button>;
```

See [Writing strings](../../how-it-works/writing-strings/) for the full set of helpers.

## Install with an AI agent

Two files help an AI coding agent set the plugin up in your project:

- [llms.txt](https://github.com/rand0mC0d3r/i18n-works/blob/main/llms.txt): a reference written for LLMs. It is also shipped in the npm package, so agents can read `node_modules/i18n-works/llms.txt`.
- [scripts/install-i18n-works.mjs](https://github.com/rand0mC0d3r/i18n-works/blob/main/scripts/install-i18n-works.mjs): a dependency-free Node script. Copy it into your repository and run `node install-i18n-works.mjs`. It installs the package with your package manager, adds `.env.local` to `.gitignore`, creates a template `.env.local`, and prints the setup steps (`vite-i18n.config.js` and `vite.config.ts`). Use `--dry-run` to preview and `--skip-install` to skip the install.

## Try the bundled examples

The [`example/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/example) folder contains a React document dashboard. It is a separate project with its own `package.json`, and it uses the published `i18n-works` package rather than this repository's source:

```sh
cd example
bun install
bun run dev      # dev server
bun run build    # production build into example/dist
```

The example reads provider keys from `example/.env.local`.

The repository also has Svelte, Solid and Astro examples in [`examples/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples). They use an offline fake provider, so they build without API keys. They install this repository's package with `file:../..`, so run `bun run build` in the repository root first, then `npm install` in the example folder. Each example has `build` and `build:de` scripts, and the Svelte and Solid examples also have `build:runtime`.
