import type { Mock } from "vitest";

import { translateLocale } from "../src/core/translate.js";
import { PartialTranslationError } from "../src/errors.js";
import { emptyLocaleFile } from "../src/io/store.js";
import type { TranslationProvider, TranslationRequest } from "../src/types.js";

const text = (id: string, source = "Save"): TranslationRequest => ({ context: "", id, source });

type Translate = TranslationProvider["translate"];

const provider = (result: Record<string, string>): { translate: Mock<Translate> } => ({
  translate: vi.fn<Translate>(() => Promise.resolve(result)),
});

const base = { locale: "de", sourceLocale: "en" };

afterEach(() => vi.restoreAllMocks());

describe("translateLocale cost logging", () => {
  it("logs the usage a provider reports, once per request, when costs is on", async () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    const p = {
      translate: vi.fn<Translate>((input) => {
        input.onUsage?.({
          ids: ["a"],
          inputTokens: 10,
          model: "gpt-4.1-mini",
          outputTokens: 5,
          provider: "openai",
        });
        return Promise.resolve({ a: "Speichern" });
      }),
    };

    await translateLocale({ ...base, costs: true, previous: emptyLocaleFile(), provider: p, requests: [text("a")] });

    expect(log).toHaveBeenCalledTimes(1);
    expect(String(log.mock.calls[0][0])).toContain("en -> de");
    expect(String(log.mock.calls[0][0])).toContain("progress 1 out of 1");
    expect(String(log.mock.calls[0][0])).toContain("gpt-4.1-mini");
    expect(String(log.mock.calls[0][0])).not.toContain("ids:");
  });

  it("logs unknown cost when a provider that reports no usage translates messages, if costs is on", async () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    const p = provider({ a: "Speichern", b: "Abbrechen" });

    await translateLocale({
      ...base,
      costs: true,
      previous: emptyLocaleFile(),
      provider: p,
      requests: [text("a"), text("b", "Cancel")],
    });

    expect(log).toHaveBeenCalledTimes(1);
    expect(String(log.mock.calls[0][0])).toContain("en -> de");
    expect(String(log.mock.calls[0][0])).toContain("progress 2 out of 2");
    expect(String(log.mock.calls[0][0])).toContain("provider reported no usage");
  });
});

describe("translateLocale cost reporting", () => {
  it("neither logs nor passes onUsage when costs is off, and returns no calls", async () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    const p = provider({ a: "Speichern" });

    const result = await translateLocale({
      ...base,
      costs: false,
      previous: emptyLocaleFile(),
      provider: p,
      requests: [text("a")],
    });

    expect(log).not.toHaveBeenCalled();
    expect(p.translate.mock.calls[0][0]).not.toHaveProperty("onUsage");
    expect(result.calls).toStrictEqual([]);
  });

  it("returns each reported request in calls, including those made before a partial failure", async () => {
    vi.spyOn(console, "log").mockReturnValue(undefined);
    const report = { ids: ["a"], inputTokens: 10, model: "gpt-4.1-mini", outputTokens: 5, provider: "openai" };
    const p: TranslationProvider = {
      translate: vi.fn<TranslationProvider["translate"]>((input) => {
        input.onUsage?.(report);
        return Promise.reject(
          new PartialTranslationError("1 messages failed to translate: busy", { a: "Speichern" }, 1),
        );
      }),
    };

    const result = await translateLocale({
      ...base,
      costs: true,
      previous: emptyLocaleFile(),
      provider: p,
      requests: [text("a"), text("b")],
    });

    expect(result.calls).toStrictEqual([report]);
  });
});

describe("translateLocale requests", () => {
  it("requests every message when the previous file is empty and stores the results with their sources", async () => {
    const p = provider({ a: "Speichern", b: "Abbrechen" });
    const result = await translateLocale({
      ...base,
      previous: emptyLocaleFile(),
      provider: p,
      requests: [text("a"), text("b", "Cancel")],
    });
    expect(p.translate).toHaveBeenCalledWith({
      messages: [text("a"), text("b", "Cancel")],
      sourceLocale: "en",
      targetLocale: "de",
    });
    expect(result.file.messages).toStrictEqual({ a: "Speichern", b: "Abbrechen" });
    expect(result.file.sources).toStrictEqual({ a: "Save", b: "Cancel" });
    expect(result).toMatchObject({ failed: 0, failure: undefined, requested: 2, untranslated: 0 });
  });

  it("does not call the provider when every message is already translated from the same source", async () => {
    const p = provider({});
    const previous = { messages: { a: "Speichern" }, sources: { a: "Save" } };
    const result = await translateLocale({ ...base, previous, provider: p, requests: [text("a")] });
    expect(p.translate).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      file: { messages: { a: "Speichern" }, sources: { a: "Save" } },
      requested: 0,
      untranslated: 0,
    });
  });

  it("re-requests a message whose recorded source no longer matches", async () => {
    const p = provider({ a: "Neu" });
    const previous = { messages: { a: "Alt" }, sources: { a: "Old text" } };
    const result = await translateLocale({ ...base, previous, provider: p, requests: [text("a")] });
    expect(p.translate.mock.calls[0][0].messages).toStrictEqual([text("a")]);
    expect(result.file.messages).toStrictEqual({ a: "Neu" });
    expect(result.file.sources).toStrictEqual({ a: "Save" });
  });
});

describe("translateLocale ICU and auto-plural checks", () => {
  it("rejects a translation that drops or renames an ICU argument so it is requested again", async () => {
    const source = "{count, plural, one {# file} other {# files}}";
    const p = provider({ a: "{anzahl, plural, one {# Datei} other {# Dateien}}" });
    const result = await translateLocale({
      ...base,
      previous: emptyLocaleFile(),
      provider: p,
      requests: [text("a", source)],
    });
    expect(result.file.messages).toStrictEqual({});
    expect(result.untranslated).toBe(1);
  });

  it("rejects an auto-plural translation that is not an ICU count plural", async () => {
    const p = provider({ a: "{anzahl} Elemente" });
    const request = { ...text("a", "{count} items"), autoPlural: true };
    const result = await translateLocale({
      ...base,
      previous: emptyLocaleFile(),
      provider: p,
      requests: [request],
    });
    expect(result.file.messages).toStrictEqual({});
    expect(result.untranslated).toBe(1);
  });

  it("accepts an auto-plural translation that adds the count argument to a source without it", async () => {
    const nobody = "{count, plural, =0 {Niemand bearbeitet} one {{name} bearbeitet} other {{name} und # weitere}}";
    const p = provider({ a: nobody });
    const request = {
      ...text("a", "{name} is editing this document"),
      autoPlural: true,
      hint: "If count = 0, then say Nobody is editing this document.",
    };
    const result = await translateLocale({
      ...base,
      previous: emptyLocaleFile(),
      provider: p,
      requests: [request],
    });
    expect(result.file.messages).toStrictEqual({ a: nobody });
    expect(result.untranslated).toBe(0);
  });
});

describe("translateLocale hints and pruning", () => {
  it("forwards an auto-plural hint unchanged to the provider", async () => {
    const p = provider({ a: "{count, plural, =0 {Jetzt} one {vor # Sekunde} other {vor # Sekunden}}" });
    const request = {
      ...text("a", "{count} seconds ago"),
      autoPlural: true,
      hint: "Use Now at zero; use Later above five",
    };
    await translateLocale({
      ...base,
      previous: emptyLocaleFile(),
      provider: p,
      requests: [request],
    });
    expect(p.translate.mock.calls[0][0].messages).toStrictEqual([request]);
  });

  it("keeps a hinted non-plural translation that has no plural branch", async () => {
    const p = provider({ a: "Hallo {name}, Euer Hoheit" });
    const request = { ...text("a", "Hello {name}"), hint: "Be very formal" };
    const result = await translateLocale({ ...base, previous: emptyLocaleFile(), provider: p, requests: [request] });
    expect(result.file.messages).toStrictEqual({ a: "Hallo {name}, Euer Hoheit" });
    expect(result.untranslated).toBe(0);
  });

  it("prunes keys for messages that are no longer active", async () => {
    const previous = { messages: { gone: "Weg", keep: "Behalten" }, sources: { gone: "Gone", keep: "Keep" } };
    const result = await translateLocale({
      ...base,
      previous,
      provider: provider({}),
      requests: [text("keep", "Keep")],
    });
    expect(result.file).toStrictEqual({ messages: { keep: "Behalten" }, sources: { keep: "Keep" } });
  });

  it("leaves messages untranslated when there is no provider, keeping the source as the fallback", async () => {
    const result = await translateLocale({ ...base, previous: emptyLocaleFile(), requests: [text("a")] });
    expect(result).toMatchObject({ file: { messages: {}, sources: {} }, requested: 1, untranslated: 1 });
  });
});

describe("translateLocale failures", () => {
  it("drops blank and non-string translations so they are requested again later", async () => {
    const p = provider({ a: "   ", b: 42 as unknown as string });
    const result = await translateLocale({
      ...base,
      previous: emptyLocaleFile(),
      provider: p,
      requests: [text("a"), text("b")],
    });
    expect(result.file.messages).toStrictEqual({});
    expect(result.untranslated).toBe(2);
  });

  it("keeps the partial translations and reports failed batches when the provider throws PartialTranslationError", async () => {
    const error = new PartialTranslationError("1 messages failed to translate: busy", { a: "Speichern" }, 1);
    const p: TranslationProvider = {
      translate: vi.fn<TranslationProvider["translate"]>(() => Promise.reject(error)),
    };
    const result = await translateLocale({
      ...base,
      previous: emptyLocaleFile(),
      provider: p,
      requests: [text("a"), text("b")],
    });
    expect(result.file.messages).toStrictEqual({ a: "Speichern" });
    expect(result).toMatchObject({ failed: 1, failure: error.message, untranslated: 1 });
  });

  it("rethrows errors that are not partial failures", async () => {
    const p: TranslationProvider = {
      translate: vi.fn<TranslationProvider["translate"]>(() => Promise.reject(new Error("offline"))),
    };
    await expect(
      translateLocale({ ...base, previous: emptyLocaleFile(), provider: p, requests: [text("a")] }),
    ).rejects.toThrow("offline");
  });
});

describe("translateLocale debug logging", () => {
  it("logs sent and received messages when debug is enabled", async () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    const p = provider({ a: "Speichern" });
    await translateLocale({
      ...base,
      debug: true,
      previous: emptyLocaleFile(),
      provider: p,
      requests: [text("a"), text("b")],
    });
    const lines = log.mock.calls.map((call) => String(call[0]));
    expect(lines).toStrictEqual([
      expect.stringMatching(/sent en -> de a: "Save" \(context: \)$/u),
      expect.stringMatching(/sent en -> de b: "Save" \(context: \)$/u),
      expect.stringMatching(/received en -> de a: "Speichern"$/u),
      expect.stringMatching(/received en -> de b: \(no translation\)$/u),
    ]);
    expect(lines[0]).toMatch(/^\[i18n-works debug\] \d{4}-\d{2}-\d{2}T/u);
  });

  it("does not log anything when debug is disabled", async () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    await translateLocale({
      ...base,
      previous: emptyLocaleFile(),
      provider: provider({ a: "Speichern" }),
      requests: [text("a")],
    });
    expect(log).not.toHaveBeenCalled();
  });
});
