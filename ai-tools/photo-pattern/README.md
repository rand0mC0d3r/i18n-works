# Photo Pattern Tooling (`ai-tools/photo-pattern`)

Deterministic, zero-cost (`$0`) diagram renderer for `i18n-works` documentation assets. It locks the `1344×756` canvas, dark slate-navy background, `logo.svg` size & placement, wordmark, badge pill, typography, card styles, and footer pill so every photo looks identical across the project.

## Files

- `theme.ts` — Locked `1344×756` canvas, color palette, typography, and component CSS.
- `icons.ts` — Canonical `logo.svg`, connector arrow, and inline SVG icon set.
- `templates.ts` — Declarative `DiagramSpec` → HTML builder (`steps`, `columns`, `custom`).
- `render.ts` — Headless Chromium + `sharp` renderer (`runCli`, `renderSpecs`) producing progressive `1344×756` JPEGs.
- `specs/` — Reusable JSON diagram specs (e.g. `react-setup.json`, `ai-providers.json`).

## Usage

Render a single spec to its configured `output` path (relative to repo root):

```sh
bun -e 'import { runCli } from "./ai-tools/photo-pattern/render.ts"; await runCli(process.argv.slice(1))' -- ai-tools/photo-pattern/specs/react-setup.json
```

Render a whole directory of specs, or write to a preview folder without overwriting docs assets:

```sh
bun -e 'import { runCli } from "./ai-tools/photo-pattern/render.ts"; await runCli(process.argv.slice(1))' -- ai-tools/photo-pattern/specs --out ./tmp-previews
```

Emit HTML only (for quick browser inspection):

```sh
bun -e 'import { runCli } from "./ai-tools/photo-pattern/render.ts"; await runCli(process.argv.slice(1))' -- ai-tools/photo-pattern/specs/react-setup.json --out ./tmp-previews --html-only
```

If headless Chrome/Edge is not in a standard location, set `CHROME_BIN=/path/to/chrome`.

## JSON Spec Format

```json
{
  "badge": "React",
  "title": "React · Hello World Setup",
  "subtitle": "4 simple steps to your first translated \"Hello World\".",
  "layout": "steps",
  "output": "documentation/src/assets/i18n-works/installation/react.jpg",
  "footer": "Requires `.env.local` + `i18n-works.config.js`",
  "cards": [
    {
      "icon": "terminal",
      "title": "1. Install",
      "subtitle": "Terminal",
      "blocks": [
        { "type": "code", "highlight": false, "code": "npm i -D i18n-works" }
      ]
    }
  ]
}
```

### Layouts

- `"steps"` — Horizontal 3–4 step cards connected by arrows.
- `"columns"` — Grid of 2, 3, or 4 cards (`"columns": 2 | 3 | 4`).
- `"custom"` — Uses the locked header/footer/background and renders `"customHtml"` in `.stage`.

### Card Block Types

- `code` — `{ "type": "code", "code": "...", "highlight": true | false }`
- `kv` — `{ "type": "kv", "items": [{ "tag": "EN", "label": "Hello World", "value": "optional" }] }`
- `chips` — `{ "type": "chips", "items": ["OpenAI", "Mistral"] }`
- `bullets` — `{ "type": "bullets", "items": ["`Ollama`", "`vLLM`"] }`
- `note` — `{ "type": "note", "text": "Inline `code` supported" }`

### Available Icons

`box`, `check`, `cloud`, `code`, `cpu`, `file`, `globe`, `key`, `languages`, `layers`, `refresh`, `settings`, `shield`, `sparkles`, `terminal`.
