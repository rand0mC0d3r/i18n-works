# i18n-works documentation

The public documentation site for [i18n-works](https://github.com/rand0mC0d3r/i18n-works), built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build). The canonical website is `https://www.i18n-works.com/`; GitHub Pages is retained as a build fallback.

Requirements: Node.js 22.18 or later, and Bun (this folder has a `bun.lock`).

## Project structure

```
.
├── astro.config.mjs        # site settings, Starlight options and the sidebar
├── src/
│   ├── content.config.ts   # Starlight content collection
│   └── content/docs/       # every page, one .md or .mdx file each
│       ├── getting-started/
│       ├── how-it-works/
│       ├── guides/
│       ├── configuration/
│       ├── providers/
│       ├── maintenance/
│       ├── contributing/
│       └── reference/
├── public/                 # static files copied as-is (favicons, etc.)
└── package.json
```

Each file under `src/content/docs/` becomes a route. The URL is the path without the extension, for example `reference/versioning.md` is served at `/reference/versioning/`.

The sidebar is written by hand in `astro.config.mjs`, not generated from the folders. A page is not listed in the navigation until you add it there.

## Commands

Run these from this folder (`documentation`):

| Command                         | Action                                                     |
| :------------------------------ | :--------------------------------------------------------- |
| `bun install --frozen-lockfile` | Install the exact versions from `bun.lock`                 |
| `bun run dev`                   | Start the dev server at `http://localhost:4321`            |
| `bun run build`                 | Build all locales into `dist/` (and `dist/<locale>/`)      |
| `bun run build:single`          | Build only `I18N_WORKS_LOCALE` (default `en`)              |
| `bun run preview`               | Serve the built `dist/` locally to check it before pushing |
| `bun run astro -- --help`       | List the Astro CLI commands                                |

## Adding a page

1. Create the `.md` or `.mdx` file in the right folder under `src/content/docs/`. Every page needs a `title` and a `description` in its frontmatter.
2. Add an entry for it in the matching group in `sidebar` in [astro.config.mjs](./astro.config.mjs). Use the slug (the path without the extension) and the group's existing style.
3. Link to other pages with relative paths, such as `../../guides/ci-builds/`. Starlight resolves them against the page URL, which ends in `/`.
4. Run `bun run build` and check that the build passes.

When a page moves or is renamed, update its sidebar entry and every link to it. The build does not fail on a broken internal link, so search the folder for the old slug.

## Building and deploying

`dist/` is gitignored and built by GitHub Actions. The Deploy docs workflow in [.github/workflows/deploy-docs.yml](../.github/workflows/deploy-docs.yml) runs on pushes to `main` that touch `documentation/` (or the workflow itself), installs dependencies with Bun (`bun install --frozen-lockfile`), runs `bun run build`, and publishes `documentation/dist` to GitHub Pages.

Run `bun run build` and `bun run preview` locally whenever you want to check the build output before pushing, and do not commit `dist/`.
