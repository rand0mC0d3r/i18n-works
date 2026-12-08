# webpack example

Bundles `src/main.js` with [webpack](https://webpack.js.org/) and the `@i18n-works/bundler-webpack` plugin. The page shows two translated strings that follow the browser's language.

## Run it

```bash
npm install
npm run build
python3 -m http.server 8080
```

Open http://localhost:8080/. The text follows the browser's preferred language. The page must be served over HTTP, so `file://` will not work for the translated content.

## Translations

By default the example keeps the source text, since no provider is configured. To translate with a local Ollama server, set the model and, if needed, the base URL:

```bash
OLLAMA_MODEL=llama3.2 OLLAMA_BASE_URL=http://127.0.0.1:11434/v1 npm run build
```

`i18n-works.config.js` uses `delivery: "runtime"`, so one build serves every locale. With the default `delivery: "build"`, each bundle would contain only one locale.

## Notes

- `webpack.config.mjs` sets `experiments: { typescript: false }`. Inside this monorepo the workspace packages ship `src/*.ts` next to `dist/*.js`, and webpack's built-in TypeScript resolution would pick the source files. Published packages ship only `dist/`, so applications do not need this setting.
- The plugin's config loader reads `i18n-works.config.js` with Node's own `import()`, not a bundler. Keep that file as plain ESM that imports only installed packages. TypeScript and extensionless relative imports fail there.
