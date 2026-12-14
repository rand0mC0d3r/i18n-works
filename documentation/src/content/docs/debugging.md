---
title: Debugging
description: Enable debug and cost logging, and read the records stored in registry.json.
icon: magnifier
---

![Debug console exchange logs, registry.json cost records, and the browse CLI costs summary view](../../assets/i18n-works/debugging.jpg)

Set `debug: true` to print every translation exchange to the console. Each line is prefixed with `[i18n-works debug]` and an ISO timestamp:

- `sent`: each message sent to the provider
- `received`: each translation received back

Set `costs: true` to log each AI request that produced translations, prefixed `[i18n-works costs]`. Each line gives the time, the locale pair, the message IDs, the provider and model, the input and output tokens, and the estimated USD cost. Costs come from a built-in price table for the default Anthropic and OpenAI models. Models without a price, Gemini, and custom providers that do not report usage show "cost unknown". Prices change, so treat the estimate as approximate. Requests that fail to parse are billed by the provider but not logged.

The same request is also stored in the `costs` object of `registry.json`, keyed by a `call_` ID, with `at`, `sourceLocale`, `locale`, `provider`, `model`, `ids`, `inputTokens`, `outputTokens` and `cost` (omitted when the model has no price). Records are written only while `costs` is on. Nothing removes them, so the object grows with every call. Calls from custom providers that do not report usage are logged but not stored.

To see these records in a table, use the costs view of the [browse command](../maintenance/browse-cli/#costs-view).
