---
title: Known limitations
description: Limitations of this beta release to review before shipping to production.
icon: warning
---

This is a beta release. Review these before shipping to production:

1. **Runtime loading.** Runtime delivery loads a catalogue per locale. A message's source text is used until its catalogue has loaded.
2. **Duplicate identical strings.** Message IDs come from the source text alone, so identical text used in several places shares one ID. Occurrences are paired by stable source ordering. This handles ordinary line shifts, but cannot guarantee identity if indistinguishable duplicates are reordered or moved independently. Such cases are reported through `onAmbiguous`, not resolved automatically.
3. **Full scan on add or remove.** Saving a file re-reads only that file. Adding or removing a source file triggers a full project scan (debounced by 150 ms), which may be slow in very large projects.
4. **What gets extracted.** Only string literals passed to `t("...")` imported from `virtual:i18n-works`, with an optional second argument of values. JSX text, attributes, template literals, unmarked JS strings, Markdown, server-rendered content and rich-text components are not extracted and need `t()` or a separate policy.
5. **Fingerprints are source-only.** Editing a message's text changes its ID and re-translates it. Changing its position or component does not.
6. **Single-file component and template parsing.** `.svelte`, `.vue`, `.astro` and AnalogJS Angular templates are parsed by optional framework adapters and their compiler peers (`svelte`, `vue`, `@astrojs/compiler` or `@angular/compiler`). Install the matching adapter and compiler only if your project has those files; otherwise a clear error names the missing package. The tested versions are in [Framework support](../framework-support/).
7. **Astro expressions cannot contain void tags.** The Astro compiler rejects a void element such as `<br>` inside a `{...}` expression, so write `<br />` or move the element out of the expression.
8. **Vue template entities inside `t()` calls.** The Vue adapter reads the raw attribute text, not the decoded value. An HTML entity inside a `t()` string is kept as written, so `t('Tom &amp; Jerry')` has the message `Tom &amp; Jerry`. Write the character itself instead. An entity in place of a quote, such as `&quot;`, fails with a parse error.
9. **Hand edits are translations.** Editing `.i18n-works/locales/<locale>.json` by hand keeps your text as that locale's translation on the next rebuild. Nothing checks it against the provider. Changing the source text gives the message a new ID and re-translates it, so the hand edit no longer applies.
10. **Hot reload is Vite only.** The Vite dev server updates the page in place. esbuild, Rollup, webpack, rspack, Parcel 2 and Turbopack rebuild on change, but you reload the page yourself. Bun's `Bun.build` has no watch mode, so Bun projects rerun the build script with `bun --watch`. See the [Bundler matrix](../bundler-matrix/).
