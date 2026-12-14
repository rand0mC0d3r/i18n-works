---
title: Reliability
description: How batching, retries, parallelism, missing messages, failed batches and safe file writes behave.
icon: padlock
---

![Six reliability safeguards in i18n-works: batching and retries, placeholder checks, partial failure handling, atomic writes, log privacy, and incremental caching](../../assets/i18n-works/reliability.jpg)

- **Batching and retries.** Built-in providers send messages in batches (`batchSize`, default 40), run up to `concurrency` batches at once (default 4), abort after `timeoutMs` (default 60000), and retry up to `maxRetries` times (default 2) with exponential backoff from `retryDelayMs` (default 500). Other 4xx errors fail immediately.
- **Limited parallelism.** The plugin translates up to `localeConcurrency` locales at once (default 2). The provider's `concurrency` is shared by all locales, so at most `concurrency` batches are in flight per provider instance, not `localeConcurrency × concurrency`. Lower `concurrency` if your provider rate-limits your account.
- **Missing messages.** If a provider omits some messages, the rest are kept. The missing ones stay in the source language until the next build retries them, and the build logs how many were left untranslated.
- **Failed batches.** If a batch fails, the other batches are still stored, and the failed messages fall back to the source text until the next build. If every batch for a locale fails, that locale keeps its previous file, and the build reports the error after writing the other locales.
- **Rejected translations.** A translation that loses or adds a placeholder, is not valid ICU, or is empty is not stored. The message shows the source text and is requested again on the next build. The build warns with the count and the reason. With `validation: true`, untranslated and oddly long translations are rejected too. See [Translation checks](../configuration/plugin-options/#translation-checks).
- **Missing provider.** With `failOnMissingProvider: true`, the build fails when a locale is missing translations and no provider is configured, instead of silently shipping English.
- **Ambiguous matches.** Duplicate identical strings whose count changed are logged as warnings. Set `onAmbiguous: "error"` to fail the build instead. When a message is paired by fingerprint, the component name breaks ties between identical strings, so reordering or renaming components keeps existing IDs.
- **Privacy in logs.** Provider errors report only the HTTP status (for example `Translation API failed (500)`). The response body is discarded so provider output is not written to logs.
- **Incremental writes.** In dev, saving an indexed source file re-reads only that file and reuses cached extractions for the rest of the project. Adding or removing a file runs a full scan. Catalogue and registry files are written only when their content actually changes.
- **Safe files.** Writes are atomic, so an interrupted build does not leave a truncated file. Corrupt `registry.json` or catalogue files are renamed to `<file>.corrupt-<timestamp>` with a warning, and the plugin continues with an empty state.
