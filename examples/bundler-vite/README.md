# vite example

Builds `src/main.js` with [Vite](https://vite.dev/) and the `@i18n-works/bundler-vite` plugin. The page shows two translated strings that follow the browser's language.

## Run it

```bash
npm install
npm run dev
```

Open the URL that Vite prints. For a production build, run `npm run build` and then `npm run preview`, which serves `dist/` on http://localhost:4173/. The text follows the browser's preferred language, so a browser set to German shows the German catalogue after a reload.

## Translations

By default the example keeps the source text, since no provider is configured. To translate with a local Ollama server, set the model and, if needed, the base URL:

```bash
OLLAMA_MODEL=llama3.2 OLLAMA_BASE_URL=http://127.0.0.1:11434/v1 npm run build
```

`i18n-works.config.js` uses `delivery: "runtime"`. Each locale's catalogue is loaded at run time, so one build serves every locale. With the default `delivery: "build"`, each bundle would contain only one locale.

## Notes

- `vite.config.mjs` adds the plugin with `i18nWorks()`. The plugin takes no arguments, so the options stay in `i18n-works.config.js`.
- `index.html` loads `src/main.js` as a module, so the page must be served over HTTP. Opening `dist/index.html` from `file://` does not work.
- This example installs the local packages with `file:` links, so run `bun run build` in the repository root first.
