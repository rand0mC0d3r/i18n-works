---
title: Overview
description: The four phases every build runs, shown as a sequence of steps.
icon: list-format
---

Every build, and every save in the dev server, runs four phases: extract, identify, translate and transform. The pages in this section follow one component through them:

1. [Writing strings](../../how-it-works/writing-strings/): the source you write, with `t()`, `tt()` and `tauto()`.
2. [Extract and identify](../../how-it-works/extract-and-identify/): finding the strings and matching them to stable IDs.
3. [Translate](../../how-it-works/translate/): sending new or changed messages to a provider.
4. [Transform](../../how-it-works/transform/): rewriting the source for the chosen [delivery mode](../../guides/delivery-modes/).

The [dev server](../../how-it-works/dev-server/) runs the same phases on each save.

## Build at a glance

```mermaid
sequenceDiagram
    autonumber
    participant Src as Source files
    participant Plugin as i18nWorks plugin
    participant Reg as registry.json
    participant Cat as locales/*.json
    participant AI as Provider

    Src->>Plugin: Files matching include
    Plugin->>Plugin: Extract messages and fingerprints
    Plugin->>Reg: Load previous IDs
    Plugin->>Plugin: Reconcile IDs, mark orphans, prune expired
    Plugin->>Cat: Load previous translations
    Plugin->>AI: Send only new or changed messages (batches)
    AI-->>Plugin: Translations
    Plugin->>Cat: Write catalogues (atomic)
    Plugin->>Reg: Write registry (atomic)
    Plugin->>Src: Transform code for the delivery mode
```

The examples in these pages use one component, `Doc`, from start to finish. IDs are shortened for readability; real IDs look like `msg_6f5e12bdbc7a4804`.
