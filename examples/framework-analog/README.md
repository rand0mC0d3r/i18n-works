# AnalogJS example

AnalogJS 3 + Angular 22 app wired with `@i18n-works/analog`. Uses an offline deterministic provider in `i18n-works.config.js` so builds require no API key.

## Run

Build the workspace packages at the repository root first (`pnpm run build`), then:

```sh
pnpm install
pnpm run build         # English build
pnpm run build:de      # German build
pnpm run build:runtime # Runtime locale switching build
pnpm run typecheck
```
