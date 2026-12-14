---
title: Design rules
description: The principles i18n-works follows for IDs, translations, fallbacks and the render path, and why each one exists.
icon: open-book
---

These rules shape the behaviour documented elsewhere.

## IDs are opaque and persistent

Message IDs are opaque strings stored in `.i18n-works/registry.json`. The code uses the ID, not the source text, so the text can change without changing the key the code uses.

The ID is matched using a hash of the normalized source text. Component names, file paths and positions are not part of the hash, so moving or renaming a file does not orphan translations. See [Extract and identify](../../how-it-works/extract-and-identify/).

Semantic fingerprints are never exposed as runtime keys. The hash is for matching across builds, so keeping it out of the runtime keeps lookups stable.

## AI never silently overwrites a translation

Existing translations are kept. A message is sent to the provider when it is new or its source text changed, because the stored `sources` entry no longer matches. Translations are stored next to the source each one was made from. See [Translate](../../how-it-works/translate/).

Overwriting would discard translations that someone may have reviewed or edited, and would spend provider credit on text that already has a translation.

## Source English is always a valid fallback

When a translation is missing, the source text is shown, and the build still succeeds. See [Transform](../../how-it-works/transform/#runtime-delivery) and [Reliability](../../reliability/).

Missing translations are normal in a new project, after a failed batch, and before a runtime catalogue has loaded. Failing the build for each of those would stop development. A project that wants strict behaviour can set `failOnMissingProvider: true`. See [Choosing a provider](../../providers/choosing-a-provider/#provider-requirement).

## Ambiguous matches are surfaced, not guessed

When identical strings appear more than once and their count changes, the plugin cannot always tell which occurrence moved. It logs a warning by default, and `onAmbiguous: "error"` fails the build. It does not pick a pairing on its own. See [Reliability](../../reliability/) and [Known limitations](../known-limitations/).

A guessed pairing could attach a translation to the wrong occurrence, so the plugin reports the case and leaves the decision to you.

## Translation happens outside the render path

Providers run during the build or in the dev server, never while the page renders. At runtime the app only looks up a string by its ID, and the translated text is either bundled or loaded per locale. See [Delivery modes](../../guides/delivery-modes/).

Rendering does not wait on a network call, so the page does not depend on a provider being reachable when a user loads it.

## One pipeline for builds and the dev server

Every build, and every save in the dev server, runs the same four phases: extract, identify, translate and transform. See [How it works](../../how-it-works/overview/).
