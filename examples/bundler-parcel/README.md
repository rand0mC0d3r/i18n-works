# Parcel 2 example

Bundles `index.html` and `src/main.js` with [Parcel 2](https://parceljs.org/) and the `@i18n-works/bundler-parcel` plugin. The page shows two translated strings that follow the browser's language.

## Run it

```bash
npm install
npm run build
npx parcel index.html
```

Open the URL Parcel prints. The text follows the browser's preferred language.

## Translations

By default the example keeps the source text, since no provider is configured. To translate with a local Ollama server, set the model and, if needed, the base URL:

```bash
OLLAMA_MODEL=llama3.2 OLLAMA_BASE_URL=http://127.0.0.1:11434/v1 npm run build
```

`i18n-works.config.js` uses `delivery: "runtime"`, so one build serves every locale. With the default `delivery: "build"`, each bundle would contain only one locale.

## Notes

- `.parcelrc` registers `./node_modules/@i18n-works/bundler-parcel/dist/resolver.cjs` and `./node_modules/@i18n-works/bundler-parcel/dist/transformer.cjs` using relative paths, which Parcel 2.9+ supports without a `parcel-*` package name prefix.
- The plugin's config loader reads `i18n-works.config.js` with Node's own `import()`, not a bundler. Keep that file as plain ESM that imports only installed packages.
