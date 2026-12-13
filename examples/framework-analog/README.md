# AnalogJS example

AnalogJS 3 + Angular 22 app wired with `@i18n-works/framework-analog`. Uses an offline deterministic provider in `i18n-works.config.js` so builds require no API key.

## Run

Build the workspace packages at the repository root first (`bun run build`), then:

```sh
npm install
npm run build         # English build
npm run build:de      # German build
npm run build:runtime # Runtime locale switching build
npm run typecheck
```
