# esbuild example

Bundles `src/main.js` with [esbuild](https://esbuild.github.io/) and the `@i18n-works/bundler-esbuild` plugin. The page shows two translated strings that follow the browser's language.

## Run it

```bash
npm install
npm run build
python3 -m http.server 8080
```

Open http://localhost:8080/. The text follows the browser's preferred language, so a browser set to German shows the German catalogue after a reload. The page must be served over HTTP, because the bundle is an ES module (`format: "esm"`) and browsers refuse module scripts from `file://`.

## Translations

By default the example keeps the source text, since no provider is configured. To translate with a local Ollama server, set the model and, if needed, the base URL:

```bash
OLLAMA_MODEL=llama3.2 OLLAMA_BASE_URL=http://127.0.0.1:11434/v1 npm run build
```

`i18n-works.config.js` uses `delivery: "runtime"`. Each locale's catalogue is loaded at run time, so one build serves every locale. With the default `delivery: "build"`, each bundle would contain only one locale.

## Notes

- `build.mjs` passes the plugin to esbuild. The plugin's config loader bundles `i18n-works.config.js`, so the config can import other modules.
- The bundle is minified and written to `dist/main.js`, which `index.html` loads.
