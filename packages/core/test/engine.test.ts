import { buildCatalogs } from "../src/core/engine.js";
import { PartialTranslationError } from "../src/errors.js";
import { reconcile } from "../src/identity/registry.js";
import type { TranslationProvider } from "../src/types.js";
import { baseInput, emptyRegistry, message } from "./engine.helpers.js";

describe("buildCatalogs hints", () => {
  it("passes a free-form hint through translation requests", async () => {
    const hinted = {
      ...message(1, "{count} seconds ago"),
      autoPlural: true,
      hint: "Use Now at zero; use Later above five",
    };
    const translate = vi.fn<TranslationProvider["translate"]>(({ messages }) =>
      Promise.resolve(
        Object.fromEntries(
          messages.map((message) => [message.id, "{count, plural, =0 {Jetzt} other {vor # Sekunden}}"]),
        ),
      ),
    );
    const provider: TranslationProvider = { translate };

    await buildCatalogs({
      ...baseInput,
      files: [{ file: "App.tsx", messages: [hinted] }],
      locales: ["de"],
      provider,
    });

    expect(translate).toHaveBeenCalledWith(
      expect.objectContaining({
        messages: [
          expect.objectContaining({
            autoPlural: true,
            hint: "Use Now at zero; use Later above five",
            source: "{count} seconds ago",
          }),
        ],
      }),
    );
  });
});

describe("buildCatalogs project instructions", () => {
  it("forwards project guidance and instructions to the translation provider", async () => {
    const translate = vi.fn<TranslationProvider["translate"]>(({ messages }) =>
      Promise.resolve(Object.fromEntries(messages.map((m) => [m.id, `de:${m.source}`]))),
    );

    await buildCatalogs({
      ...baseInput,
      files: [{ file: "App.tsx", messages: [message(1, "Save")] }],
      guidance: "Keep brand names intact",
      instructions: "Use formal register",
      locales: ["de"],
      provider: { translate },
    });

    expect(translate).toHaveBeenCalledWith(
      expect.objectContaining({
        guidance: "Keep brand names intact",
        instructions: "Use formal register",
      }),
    );
  });
});

describe("buildCatalogs hinted sources", () => {
  it("generates a source-locale catalogue for hinted tt() messages only", async () => {
    const hinted = {
      ...message(1, "{count} minutes ago"),
      autoPlural: true,
      hint: "Use Now at zero",
    };
    const plain = message(30, "Save");
    const translations: Record<string, string> = {
      Save: "Save",
      "{count} minutes ago": "{count, plural, =0 {Booya} one {# minute ago} other {# minutes ago}}",
    };
    const translate = vi.fn<TranslationProvider["translate"]>(({ messages }) =>
      Promise.resolve(Object.fromEntries(messages.map((m) => [m.id, translations[m.source]]))),
    );
    const provider: TranslationProvider = { translate };

    const result = await buildCatalogs({
      ...baseInput,
      files: [{ file: "App.tsx", messages: [hinted, plain] }],
      locales: ["de"],
      provider,
    });

    const ids = Object.fromEntries(result.messages.map((message) => [message.source, message.id]));
    expect(result.sourceFile.messages[ids["{count} minutes ago"]]).toBe(
      "{count, plural, =0 {Booya} one {# minute ago} other {# minutes ago}}",
    );
    expect(result.sourceFile.messages[ids["Save"]]).toBe("Save");
  });
});

describe("buildCatalogs tauto and locales", () => {
  it("rewrites the English source of a tauto() hint from its seed", async () => {
    const tauto = { ...message(1, "Hello {name}"), hint: "Be very formal" };
    const greetings: Record<string, string> = { de: "Hallo {name}", en: "Most gracious greetings, {name}." };
    const translate = vi.fn<TranslationProvider["translate"]>(({ messages, targetLocale }) =>
      Promise.resolve(Object.fromEntries(messages.map((m) => [m.id, greetings[targetLocale]]))),
    );

    const result = await buildCatalogs({
      ...baseInput,
      files: [{ file: "App.tsx", messages: [tauto] }],
      locales: ["de"],
      provider: { translate },
    });

    expect(translate).toHaveBeenCalledWith(
      expect.objectContaining({
        messages: [expect.objectContaining({ hint: "Be very formal", source: "Hello {name}" })],
        targetLocale: "en",
      }),
    );
    expect(result.sourceFile.messages[result.messages[0].id]).toBe("Most gracious greetings, {name}.");
  });

  it("builds the source catalogue and translates every requested locale", async () => {
    const provider: TranslationProvider = {
      translate: vi.fn<TranslationProvider["translate"]>(({ messages, targetLocale }) =>
        Promise.resolve(Object.fromEntries(messages.map((m) => [m.id, `${targetLocale}:${m.source}`]))),
      ),
    };
    const result = await buildCatalogs({
      ...baseInput,
      files: [{ file: "App.tsx", messages: [message(1, "Save"), message(20, "Cancel")] }],
      locales: ["de", "fr"],
      provider,
    });
    const [saveId, cancelId] = result.messages.map((m) => m.id);
    expect(result.sourceFile.messages).toStrictEqual({ [cancelId]: "Cancel", [saveId]: "Save" });
    expect(result.locales.get("de")?.file.messages).toStrictEqual({ [cancelId]: "de:Cancel", [saveId]: "de:Save" });
    expect(result.locales.get("fr")?.file.messages).toStrictEqual({ [cancelId]: "fr:Cancel", [saveId]: "fr:Save" });
    expect(result.failures.size).toBe(0);
    expect(result.registry.entries[saveId]).toMatchObject({ source: "Save", status: "active" });
  });
});

describe("buildCatalogs registry and previous files", () => {
  it("does not mutate the registry it is given", async () => {
    const registry = emptyRegistry();
    await buildCatalogs({ ...baseInput, files: [{ file: "App.tsx", messages: [message(1)] }], locales: [], registry });
    expect(registry.entries).toStrictEqual({});
  });

  it("keeps the previous file for a locale whose translation threw and reports the error", async () => {
    const error = new Error("quota exceeded");
    const replies: Record<string, () => Promise<Record<string, string>>> = {
      de: () => Promise.resolve({}),
      fr: () => Promise.reject(error),
    };
    const provider: TranslationProvider = {
      translate: vi.fn<TranslationProvider["translate"]>(({ targetLocale }) => replies[targetLocale]()),
    };
    const result = await buildCatalogs({
      ...baseInput,
      files: [{ file: "App.tsx", messages: [message(1)] }],
      locales: ["de", "fr"],
      provider,
    });
    expect(result.locales.has("de")).toBeTruthy();
    expect(result.locales.has("fr")).toBeFalsy();
    expect(result.failures.get("fr")).toBe(error);
  });
});

describe("buildCatalogs failures and reuse", () => {
  it("uses the previous locale file when one exists and does not translate messages already stored", async () => {
    const translate = vi.fn<TranslationProvider["translate"]>(() => Promise.resolve({}));
    const provider: TranslationProvider = { translate };
    const first = await buildCatalogs({
      ...baseInput,
      files: [{ file: "App.tsx", messages: [message(1)] }],
      locales: ["de"],
      provider,
    });
    const [{ id }] = first.messages;
    const previous = new Map([["de", { messages: { [id]: "Speichern" }, sources: { [id]: "Save" } }]]);
    const second = await buildCatalogs({
      ...baseInput,
      files: [{ file: "App.tsx", messages: [message(1)] }],
      locales: ["de"],
      previous,
      provider,
      registry: first.registry,
    });
    expect(translate).toHaveBeenCalledTimes(1);
    expect(second.locales.get("de")?.file.messages).toStrictEqual({ [id]: "Speichern" });
  });

  it("returns ambiguous sources and pruned orphans from the registry reconciliation", async () => {
    const first = reconcile(emptyRegistry(), [message(1), message(50), message(90, "Other")]);
    const result = await buildCatalogs({
      ...baseInput,
      files: [{ file: "App.tsx", messages: [message(1)] }],
      locales: [],
      orphanRetentionMinutes: 0,
      registry: first.registry,
    });
    expect(result.ambiguous).toStrictEqual(["Save"]);
    // The second "Save" occurrence and "Other" are both gone from the source, and retention is 0.
    expect(result.pruned.map((e) => e.source)).toStrictEqual(["Save", "Other"]);
    expect(result.locales.size).toBe(0);
  });
});

describe("buildCatalogs ordering and partial results", () => {
  it("returns the translation messages in the order the files were given", async () => {
    const result = await buildCatalogs({
      ...baseInput,
      files: [
        { file: "A.tsx", messages: [message(1, "First", "A.tsx")] },
        { file: "B.tsx", messages: [message(1, "Second", "B.tsx")] },
      ],
      locales: [],
    });
    expect(result.messages.map((m) => [m.file, m.source])).toStrictEqual([
      ["A.tsx", "First"],
      ["B.tsx", "Second"],
    ]);
  });

  it("keeps partial translations from a locale whose batches partly failed", async () => {
    const provider: TranslationProvider = {
      translate: vi.fn<TranslationProvider["translate"]>(({ messages }) =>
        Promise.reject(new PartialTranslationError("1 messages failed", { [messages[0].id]: "Speichern" }, 1)),
      ),
    };
    const result = await buildCatalogs({
      ...baseInput,
      files: [{ file: "App.tsx", messages: [message(1)] }],
      locales: ["de"],
      provider,
    });
    expect(result.locales.get("de")).toMatchObject({
      failed: 1,
      file: { messages: { [result.messages[0].id]: "Speichern" } },
    });
  });
});
