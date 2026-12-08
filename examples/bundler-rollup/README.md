# Rollup example

Bundles `src/main.js` with [Rollup](https://rollupjs.org/) and the `@i18n-works/bundler-rollup` plugin. The page shows two translated strings that follow the browser's language.

## Run it

```bash
npm install
npm run build
python3 -m http.server 8080
```

Open http://localhost:8080/. The text follows the browser's preferred language. The page must be served over HTTP, because the bundle is an ES module and browsers refuse module scripts from `file://`.

## Translations

By default the example keeps the source text, since no provider is configured. To translate with a local Ollama server, set the model and, if needed, the base URL:

```bash
OLLAMA_MODEL=llama3.2 OLLAMA_BASE_URL=http://127.0.0.1:11434/v1 npm run build
```

`i18n-works.config.js` uses `delivery: "runtime"`, so one build serves every locale. With the default `delivery: "build"`, each bundle would contain only one locale.

## Notes

- `rollup.config.mjs` uses `format: "es"` with `inlineDynamicImports: true`. Top-level `await` in the runtime requires an ES output, and the single file avoids code splitting.
- `@rollup/plugin-node-resolve` resolves the `i18n-works/runtime` import.
