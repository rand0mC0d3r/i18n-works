# Copilot instructions

## Dependencies

Keep every entry in `dependencies` and `devDependencies` in [package.json](../package.json), in [documentation/package.json](../documentation/package.json), and in every `package.json` under [examples/](../examples) on its latest version.

- Perform this dependency audit at the start of every working day and keep all package manifests and lockfiles up to date on the latest available versions.
- Run `bun outdated` at the repository root, in `documentation/`, and in every example with a `bun.lock` (such as `examples/framework-react` and `examples/bundler-bun`), run `npm outdated` in every other example with a `package-lock.json`, and compare the results before starting other work.
- Check for updates before starting new work, and update any package that has a newer version. Use the package manager of each directory: `bun outdated` at the root, in `documentation/`, and in examples with a `bun.lock`, and `npm outdated` in the other examples (`package-lock.json`).
- Update the examples and documentation together with the root packages, not as a separate task, so the whole repository stays on the latest versions.
- If an update needs code changes or migrations (breaking API changes, config changes, renamed exports), stop all other active tasks and focus on the update first, with priority, until it is done.
- Do not start other work until all new packages are installed and the project runs on the latest versions. Then run `bun run check`.
- Report which packages were updated, and their old and new versions, in your summary to the user.
- Do not attempt to update `solid` to `solid2`. Leave that package out of every update, migration, and `outdated` follow-up.

## Checks

Always run `bun run check` before finishing any change, and keep it at 0 errors with all tests green.

- `bun run check` runs typecheck, format, lint, knip (unused files, exports and dependencies) and the test suite with coverage (`scripts/check.ts`).
- Fix every failure it reports, including formatting and lint errors, before you report the work as done. Do not disable rules, add ignore comments, or skip tests to get past them.
- If a failure is in code you did not change, still fix it, because the goal is 0 errors.
- Report the result of the check in your summary to the user.

## Documentation

Always keep the documentation up to date with every change, including its SVG diagrams and terminal views, without waiting to be asked.

- Update the affected pages in [documentation/src/content/docs](../documentation/src/content/docs) when behaviour, options, commands, packages, install steps or requirements change. Also update [llms.txt](../llms.txt) and the package READMEs under `packages/` when they are affected.
- Keep generated, code-defined SVG diagrams and terminal views in [documentation/src/assets/i18n-works](../documentation/src/assets/i18n-works) in sync with code changes:
  - Whenever `browse` CLI screens, layout, wording, keybindings, colours, or `--list` / `--json` output change (or a new `browse` view is added), update [packages/cli/scripts/render-browse-photos.ts](../packages/cli/scripts/render-browse-photos.ts) / [packages/cli/scripts/fixture.ts](../packages/cli/scripts/fixture.ts) as needed and regenerate the terminal SVGs with `bun run docs:browse-photos`. Visually inspect every updated SVG before rebuilding the docs.
  - Whenever other documented flows, options, providers, or framework setups change, update the matching spec under [scripts/docs-photos/](../scripts/docs-photos) and regenerate the `1344×756` diagrams in `documentation/src/assets/i18n-works/` with `bun run docs:diagram-photos` (or regenerate all 49 SVG assets including `browse` screenshots with `bun run docs:photos`).
- When a framework is added, removed, or its tested versions change, also update the "Frameworks" cards in [documentation/src/content/docs/index.mdx](../documentation/src/content/docs/index.mdx) so they match the tested versions in `reference/framework-support.md`.
- Follow [documentation/AGENTS.md](../documentation/AGENTS.md) for the site: use bun there, run `bun run build`, and check internal links in the built `dist/`.
- Report which documentation pages and generated SVG assets you changed in your summary to the user.

## Performance work

Before changing caches, the registry, extraction, or the transform hook, read [docs/performance-diary.md](../docs/performance-diary.md). It records what worked, what regressed (for example, `Intl.Collator` in registry sorts), and the measurement pitfalls. Add a dated entry there when you learn something new.

## Development diary

Keep lessons from feature work in [docs/diary.md](../docs/diary.md). Read it before adding options, changing types, or touching lint-sensitive code, and add a dated entry when you learn something new. Use this file instead of the memory store for these notes, because the memory service is not available for this repository.

## Test coverage

Keep statements, branches, functions and lines coverage of `packages/*/src/**` (including `packages/i18n-works/src/**`) at or above 95%, and keep it up to date.

- Measure with `bun run test:coverage`, which runs vitest with v8 coverage over `packages/*/src/**`.
- Before finishing any change to package code, or to tests that affect coverage, run the command and confirm all four metrics are at least 95%.
- If any metric is below 95%, write the missing unit tests yourself, without waiting to be asked. Start with the uncovered lines and branches in the coverage report, then re-run the command until every metric passes.
- Add focused tests in the matching package `test/` file (mirror the `src/` path) for new or changed behaviour, and for any uncovered code you find. Write each case once and cover edge cases, such as error paths and empty inputs.
- Do not write tests that only restate the implementation, check constants, or exercise language behaviour, since they inflate coverage without testing anything.
- When you change or move package code, audit the tests that cover it. Remove tests that are irrelevant now, such as tests for deleted or renamed code, and fix tests that no longer make sense, such as assertions tied to old file layouts, old names, or behaviour that has changed. Update them to test the current behaviour, or delete them if they only restate the implementation.
- Do not keep a test just to hold up coverage. If removing a test drops coverage below 95%, replace it with a test that checks real behaviour.
- Do not lower the threshold or exclude files from coverage to pass.
- Report the final four metrics in your summary to the user, plus any tests you removed or changed and why.
