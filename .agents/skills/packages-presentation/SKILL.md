---
name: packages-presentation
description: >-
  Generate or update the standalone interactive HTML package architecture
  presentation (docs/packages-presentation.html) for i18n-works. Use this skill
  when the user asks to create, regenerate, or update a visual HTML
  presentation or slide deck of the i18n-works packages, theme, logo, and
  architecture.
---

# i18n-works Packages Presentation

Use this runbook to build or refresh a self-contained, single-file HTML slide deck (`docs/packages-presentation.html`) that stays faithful to the `i18n-works` brand, theme, and live repository metadata.

## 1. Gather Authoritative Data First

Never reuse package counts, versions, or sizes from an older presentation. Read the live sources of truth before writing HTML:

1. **Brand & Theme**
   - [logo.svg](../../../documentation/src/assets/i18n-works/logo.svg): Use the exact SVG paths and gradients (`#iw-bg`, `#iw-rim`, `#iw-paren`, `#iw-star`, and the radial `#iw-glow` circle) for both the inline SVG favicon and the header/hero marks.
   - [custom.css](../../../documentation/src/styles/custom.css): Match the mist-paper light (`#f8f9fb`, `#ffffff`, `#141d2b`, `#2f6096`) and deep slate-navy dark (`#0f141c`, `#151c27`, `#eef3f9`, `#5e8fc4`, `#a58fd8`, `#69b88c`, `#d4a05c`) palette and subtle radial ambient background.
2. **Packages & Dependencies**
   - Inspect all `packages/*/package.json` manifests for exact `name`, `version`, `exports`, `dependencies`, and `peerDependencies`.
   - Read [packages.md](../../../documentation/src/content/docs/reference/packages.md) for the umbrella subpath table and internal dependency topology.
3. **Matrices, Footprint & Presets**
   - [bundler-matrix.md](../../../documentation/src/content/docs/reference/bundler-matrix.md): 8 bundlers, peer floors, latest CI-tested versions, chunking, watch/HMR, and source-map behavior.
   - [framework-support.md](../../../documentation/src/content/docs/reference/framework-support.md): Tested frameworks and minimal/latest versions.
   - [dist-footprint.md](../../../documentation/src/content/docs/reference/dist-footprint.md): Browser bundle costs (`build` vs `runtime` mode), per-package `dist/` sizes, and transitive `node_modules` weight.
   - [presets.ts](../../../packages/providers/src/presets.ts), [locales.ts](../../../packages/core/src/locales.ts), and [cli/src/index.ts](../../../packages/cli/src/index.ts): Hosted/local AI provider presets, locale group presets, and CLI commands.

## 2. Web Platform & Accessibility Standards

Run `modern-web-guidance` first for HTML/CSS/JS patterns, and apply these baseline conventions:

- **Color Scheme & Theme Toggle**:
  - Use CSS `light-dark()` tokens on `:root` with `color-scheme: light dark` and `:has(> head > meta[name="color-scheme"][content="dark"|"light"])`.
  - Include a tiny blocking inline `<script>` right after `<meta name="color-scheme">` to apply `localStorage.getItem("color-scheme")` without FOUC, and sync across tabs via `window` `storage` events.
  - Keep the toggle two-state (system default vs. explicit override) and never retroactively clear a pinned override when OS `prefers-color-scheme` changes.
- **Native `<dialog>` Overlays**:
  - Use `<dialog closedby="any">` for the Slide Index and Keyboard Shortcuts modals, opened via `command="show-modal"` / `commandfor` (or `showModal()` from keyboard shortcuts).
  - Do not add `role="dialog"` or `aria-modal`. Include `overscroll-behavior: contain` on `dialog:modal` and `dialog::backdrop` (`overflow: hidden` on `::backdrop`), plus a pointer-position light-dismiss fallback when `closedBy` is unsupported.
- **Slide Transitions & Focus**:
  - Wrap slide switches in `document.startViewTransition()` (feature-detected), disable motion under `@media (prefers-reduced-motion: reduce)`, and route focus to the newly revealed slide's heading (`tabindex="-1"`).
  - Support keyboard navigation: `ArrowLeft`/`ArrowRight`, `PageUp`/`PageDown`, `Space`, `Home`/`End`, `M` (index), `?` (shortcuts), `T` (theme), and `/` (focus package search).

## 3. Slide Deck Structure & Interactive Visuals

Keep the presentation visual, scannable, and interactive across 13 focused slides:

1. **Overview & Pipeline**: Hero with animated logo glow, KPI strip (package count, subpaths, bundlers, frameworks, AI presets, coverage gate), and an interactive **5-stage pipeline walkthrough** (`compiler` -> `core` -> `providers` -> `build` -> `runtime`).
2. **Dependency Graph**: Interactive **5-tier SVG dependency graph** with tier filter chips and clickable/keyboard-focusable package nodes that highlight connected edges and update a live detail bar.
3. **Package Inventory**: Searchable, category-filtered table of all workspace packages with `dist/` sizes, internal deps, and peer deps.
4. **Umbrella Entrypoint**: Subpath export table and zero-arg `i18n-works.config.js` example.
5. **Core Engine**: Fingerprinting (`msg_<hex>`), `IndexState`, `locales` presets, and ICU/options validation.
6. **Compiler & Runtime**: Side-by-side `build` vs `runtime` output comparison and `es2022` runtime APIs.
7. **AI Providers**: Tabbed explorer for hosted services, local runtimes, and `FallbackProvider` / env discovery.
8. **Build Brain & Unplugin**: Separation between `@i18n-works/build` orchestration and `@i18n-works/unplugin`.
9. **Bundlers & CI Matrix**: Tabbed config snippets for all 8 bundlers + full feature/version matrix.
10. **Frameworks & Adapters**: SFC auto-adapters (`svelte`, `vue`, `astro`), `analog`, `next`, and the tested platform matrix.
11. **Dist & Bundle Footprint**: Visual bar charts comparing browser payload sizes (`0 B` plain build vs `runtime` mode) and installed `dist/` deltas.
12. **CLI & WordPress CMS**: `@i18n-works/cli` commands/exports alongside `@i18n-works/cms-wordpress`.
13. **Interactive Package Selector**: Bundler + Framework + CMS radio/checkbox configurator generating the live install command, import snippet, package count, and `dist/` footprint with one-click copy, plus engineering guarantees.

## 4. Verification

After generating or updating `docs/packages-presentation.html`:

1. Validate all inline `<script>` blocks and slide count:
   ```sh
   bun -e "const html = await Bun.file('docs/packages-presentation.html').text(); const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]; scripts.forEach((m, i) => { new Function(m[1]); console.log('Script', i + 1, 'syntax OK'); }); console.log('Slides:', (html.match(/data-slide=/g) || []).length);"
   ```
2. Check formatting with `bun fmt --check docs/packages-presentation.html` (and run `bun fmt docs/packages-presentation.html` if needed).
