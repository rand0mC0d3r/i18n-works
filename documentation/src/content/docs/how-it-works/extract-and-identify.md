---
title: Phase 1 - Extract and identify
description: How the compiler finds t() calls, assigns stable message IDs, and tracks removed messages as orphans.
icon: magnifier
---

![Extract and persistent message identity lifecycle in i18n-works](../../../assets/i18n-works/extract-and-identify.jpg)

## Extract

The compiler parses each file in `include` and records every `t("...")` call with its component and a fingerprint. Nothing is written yet.

```jsonc
[
  { "source": "Save the current document", "component": "Doc", "fingerprint": "6e396974a738eb3f26898d35" },
  { "source": "Save", "component": "Doc", "fingerprint": "1509f561f2416598629b886a" },
  { "source": "You have", "component": "Doc", "fingerprint": "af3f12e161fdb1cbbb73000e" },
  { "source": "document", "component": "Doc", "fingerprint": "43cc23fa52b87b4cc1d02b5b" },
  { "source": "documents", "component": "Doc", "fingerprint": "9b16b44d0e0a5cac4f968bef" },
]
```

- Only calls to a `t` imported from `virtual:i18n-works` are extracted. An unrelated `t()` from another library is ignored.
- A call is ignored when its first argument is not a string literal, for example a variable or a template literal. A second argument that is a spread (`t("Hi", ...args)`) is ignored too, since its values cannot be read statically. Such calls are returned unchanged at runtime and are not translated.
- Strings with no letters, such as `t("…")` or `t("12")`, are skipped.

## Identify

Each extracted message is matched against `.i18n-works/registry.json`:

- A match keeps the existing ID.
- A new message gets a new opaque ID.
- A message that disappears is marked `orphaned`, not deleted, so its ID can come back.

```jsonc
// .i18n-works/registry.json (excerpt)
{
  "version": 1,
  "entries": {
    "msg_a1": {
      "id": "msg_a1",
      "source": "Save the current document",
      "component": "Doc",
      "fingerprint": "6e396974a738eb3f26898d35",
      "location": "/path/to/app/src/Doc.tsx:183",
      "status": "active",
      "firstSeen": "2026-11-02T17:28:36.128Z",
      "lastSeen": "2026-11-14T14:54:42.201Z",
    },
  },
  "costs": {},
}
```

The `costs` object holds one record per AI call, next to `entries`. It is written only when the [`costs`](../../configuration/plugin-options/) option is on, and is described under [Debugging](../../debugging/).

The fingerprint is a hash of the normalized source text only. Component names, file paths and positions are not part of it, so moving or renaming a file or component does not change the ID. Whitespace-only edits do not change it either. `location` is informational and is not part of identity.

### Message lifecycle

```mermaid
stateDiagram-v2
    [*] --> active: New text gets a new ID
    active --> orphaned: Removed from source
    orphaned --> active: Same text returns, same ID
    orphaned --> [*]: Retention expired, deleted
```

A deleted message that returns later gets a new ID and is translated again. Retention is set by [`orphanRetentionMinutes`](../../configuration/plugin-options/).
