---
title: Installation with AI
description: Copy a prompt into an AI coding agent's chat to install and configure i18n-works in a React and Vite project.
---

Open your AI coding agent in the root of your React and Vite project, then paste the prompt below into its chat. The agent reads the package's agent reference, installs the package and writes the configuration files. It follows the same steps as [Installation](/getting-started/installation/).

```text
Set up i18n-works in this React + Vite project.

First read the agent reference: use node_modules/i18n-works/llms.txt if
the package is already installed, otherwise fetch https://raw.githubusercontent.com/rand0mC0d3r/i18n-works/main/llms.txt.
Install i18n-works as a dev dependency with this project's existing
package manager, and check that Vite 8 or later and Node.js 26 or later
are in use.

Create vite-i18n.config.js next to vite.config.ts with the locales,
sourceLocale and provider options, reading API keys from .env.local
with loadEnv.

In vite.config.ts, add i18nWorks() to the plugins before
the React plugin. Make sure .gitignore ignores .env.local, and create
a .env.local template with empty values for the keys.

Never write real API
keys into a file or into this chat. Do not commit anything. Run the build
to confirm the config loads. A missing API key is expected at this stage,
so report it instead of working around it. When you finish, list the files
you changed and the keys I still need to fill in.
```

After the agent finishes:

1. Review the changed files, especially `vite-i18n.config.js` and `vite.config.ts`.
2. Add your provider key to `.env.local`. Use the variable names in [Installation](/getting-started/installation/#2-add-your-api-key).
3. Run the build again to generate `.i18n-works/`, then commit that folder with your changes.

To run the bundled install script instead, copy [scripts/install-i18n-works.mjs](https://github.com/rand0mC0d3r/i18n-works/blob/main/scripts/install-i18n-works.mjs) into your repository and run `node install-i18n-works.mjs --dry-run` first to preview the changes.
