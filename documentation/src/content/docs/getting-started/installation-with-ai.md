---
title: Installation with AI
description: Copy a prompt into an AI coding agent's chat to install and configure i18n-works in a Vite, Astro, AnalogJS or Next.js project.
icon: star
---

![Four-step AI-assisted installation flow: paste prompt, pick locales, generate config and templates, then add your API key and build](../../../assets/i18n-works/installation-with-ai.jpg)

Open your AI coding agent in the root of your project (React, Next.js, Preact, Solid, Svelte, Vue, Astro, AnalogJS, TanStack Start, React Router 8, Lit, Web Components or plain TypeScript), then paste the prompt below into its chat. The agent reads the package's agent reference, installs the right packages for your framework and bundler, asks which languages you want translated, and writes the configuration files. Answer its language question in the chat. It follows the same steps as [Installation](../../getting-started/installation/).

```text
Set up i18n-works in this project. First read the agent reference: use node_modules/i18n-works/llms.txt if the package is already installed, otherwise fetch https://raw.githubusercontent.com/rand0mC0d3r/i18n-works/main/llms.txt. Detect this project's framework and bundler, install i18n-works (plus any matching optional framework or bundler adapter from llms.txt) with the project's existing package manager, and check that Node.js 22.18 or later and a supported bundler version (for Vite, 4.4 or later; Vite 8 is the most tested) are in use.

Once the packages are installed, stop and ask me which languages the translations should target, and do not guess. Propose a few options and explain them. Options include a bundle such as locales.EUROPE, locales.NORDIC, locales.ASIA, locales.AMERICAS or locales.WORLDWIDE_POPULAR, or a short list of BCP 47 codes such as ["en", "de", "fr"]. Explain that a bundle is a ready-made list of languages exported from i18n-works as locales, that it can be spread into the locales option with ..., and that extra codes can be added next to it, for example [...locales.NORDIC, "et"].

After I answer, create i18n-works.config.js in the project root with the locales option set to my choice (import { locales } from "i18n-works" when I pick a bundle), a sourceLocale option for the language the code is written in, and provider options that read API keys from .env.local (using loadEnv with Vite). Wire the plugin into the project's build config following llms.txt (for Vite frameworks, import i18nWorks from "i18n-works/vite" and place i18nWorks() before the framework plugin; for Astro, under astro.config; for AnalogJS, use @i18n-works/analog after angular(); for Next.js, use @i18n-works/next/turbopack for Turbopack or withI18nWorks() from @i18n-works/next for webpack). Add /// <reference types="i18n-works/client" /> if TypeScript needs virtual:i18n-works types.

Make sure .gitignore ignores .env.local, and create a .env.local template with empty values for the keys. Never write real API keys into a file or into this chat. Do not commit anything. Run the build to confirm the config loads. A missing API key is expected at this stage, so report it instead of working around it. When you finish, list the files you changed, the locales I chose, and the keys I still need to fill in.

Once the project compiles with i18n-works, ask me whether to start replacing user-facing text in JSX/templates and other meaningful places with simple t() calls or also use the more expressive helpers (tt() for auto-plurals, tauto() for hinted strings, tpick() for enum/status switches, or ICU MessageFormat), and ask how structured the rollout should be (for example, all pages at once or specific components/routes first). Meanwhile, suggest opening a browser tab to the documentation at https://www.i18n-works.com/ (and https://www.i18n-works.com/how-it-works/writing-strings/) so I can review the API and string-wrapping patterns.
```

After the agent finishes:

1. Review the changed files, especially `i18n-works.config.js` and `vite.config.ts`.
2. Add your provider key to `.env.local`. Use the variable names in [Installation](../../getting-started/installation/#2-add-your-api-key).
3. Run the build again to generate `.i18n-works/`, then commit that folder with your changes.

To run the bundled install script instead, copy [scripts/install-i18n-works.mjs](https://github.com/rand0mC0d3r/i18n-works/blob/main/scripts/install-i18n-works.mjs) into your repository and run `node install-i18n-works.mjs --dry-run` first to preview the changes.
