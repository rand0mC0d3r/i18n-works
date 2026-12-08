---
title: Install with Rollup
description: Set up i18n-works in a project that builds with Rollup. Add the @i18n-works/bundler-rollup plugin and node-resolve to your build, then import t from virtual:i18n-works.
---

Get an API key as described in [step 2](../#2-add-your-api-key). Then follow the steps below instead of steps 1, 3 and 4, which assume Vite. The options file is the same `vite-i18n.config.js` for every bundler.

## Install the Rollup plugin

Install the plugin, Rollup, the `i18n-works` package and `@rollup/plugin-node-resolve`. The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI. Node-resolve is needed because Rollup leaves the bare `i18n-works/runtime` import external unless a plugin resolves it:

```sh
npm install -D @i18n-works/bundler-rollup rollup i18n-works @rollup/plugin-node-resolve
```

## Create the options file

Create `vite-i18n.config.js` in the project root, as described in [step 3](../#3-configure-vite). The file is bundled with Rollup before it is loaded, so it can import other modules.

```js title="vite-i18n.config.js"
export default {
  locales: ["en", "de"],
  sourceLocale: "en",
};
```

## Add the plugin to the build

Add `i18nWorks()` to the `plugins` list, before other transforms such as TypeScript. It takes no arguments:

```js title="rollup.config.mjs"
import i18nWorks from "@i18n-works/bundler-rollup";
import { nodeResolve } from "@rollup/plugin-node-resolve";

export default {
  input: "src/main.ts",
  output: { file: "dist/main.js", format: "es" },
  plugins: [i18nWorks(), nodeResolve()],
};
```

Rollup has no working-directory option, so run the build from the project root. The plugin reads `vite-i18n.config.js` and the `src/` folder from the current directory, as the Rollup CLI does.

## Use t() in your code

```ts title="src/main.ts"
import { t } from "virtual:i18n-works";

document.body.textContent = t("Save");
```

## Watch mode

`rollup --watch` rebuilds on file changes, and each rebuild syncs the source files again. Rollup has no hot module replacement, so reload the page after a rebuild. Options are loaded once, so restart the watcher after you change `vite-i18n.config.js`.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
