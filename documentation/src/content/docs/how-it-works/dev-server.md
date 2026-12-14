---
title: Dev server
description: How saving a file in the Vite dev server re-runs the phases and pushes only changed catalogues to the browser.
icon: laptop
---

![Four-step incremental HMR update flow in the i18n-works dev server](../../../assets/i18n-works/dev-server.jpg)

Saving a file re-reads only that file, reuses the cached extraction for the rest of the project, and pushes only the catalogues that changed to the browser, so the page updates without a reload.

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer
    participant Vite as Vite dev server
    participant Plugin as i18nWorks plugin
    participant Browser as Browser

    Dev->>Vite: Saves src/Doc.tsx
    Vite->>Plugin: File changed (debounced)
    Plugin->>Plugin: Re-read saved file, reuse cached extractions
    Plugin->>Plugin: Identify, translate new or changed messages
    Plugin-->>Browser: i18n-works:update (changed locales only)
    Browser->>Browser: Re-render with new text
```

Locales that did not change are not sent. Adding or removing a file runs a full project scan instead, debounced by 150 ms.
