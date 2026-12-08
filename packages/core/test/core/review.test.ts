import type { Mock } from "vitest";

import type { ReviewContext } from "../../src/core/review.js";
import { countSharedTranslations, reviewTranslation } from "../../src/core/review.js";
import { translateLocale } from "../../src/core/translate.js";
import { emptyLocaleFile } from "../../src/io/store.js";
import type { TranslationProvider, TranslationRequest } from "../../src/types.js";

const request = (source: string, id = "a"): TranslationRequest => ({ context: "", id, source });

const review = (validation: boolean, locale = "de", sourceLocale = "en"): ReviewContext => ({
  locale,
  sourceLocale,
  validation,
});

type Translate = TranslationProvider["translate"];

const provider = (result: Record<string, string>): { translate: Mock<Translate> } => ({
  translate: vi.fn<Translate>(() => Promise.resolve(result)),
});

afterEach(() => vi.restoreAllMocks());

describe("reviewTranslation", () => {
  it("reports a dropped placeholder by name, with or without validation", () => {
    const source = request("Welcome back, {username}");
    expect(reviewTranslation(source, "Willkommen zurück", review(false))).toStrictEqual(["missing {username}"]);
    expect(reviewTranslation(source, "Willkommen zurück", review(true))).toStrictEqual(["missing {username}"]);
  });

  it("rejects source text left unchanged across languages only when validation is on", () => {
    const source = request("Settings");
    expect(reviewTranslation(source, "Settings", review(false))).toStrictEqual([]);
    expect(reviewTranslation(source, "settings ", review(true))).toStrictEqual(["source text left as is"]);
  });

  it("does not treat unchanged text as leaked for a same-language locale or a very short source", () => {
    expect(reviewTranslation(request("Settings"), "Settings", review(true, "en-GB"))).toStrictEqual([]);
    expect(reviewTranslation(request("Hi"), "Hi", review(true))).toStrictEqual([]);
  });

  it("rejects a translation far shorter or longer than its source only when validation is on", () => {
    const source = request("Save changes to your profile");
    expect(reviewTranslation(source, "OK", review(false))).toStrictEqual([]);
    expect(reviewTranslation(source, "OK", review(true))).toStrictEqual(["length out of range"]);
    expect(reviewTranslation(request("Save changes"), "x".repeat(40), review(true))).toStrictEqual([
      "length out of range",
    ]);
  });

  it("rejects blank text as empty", () => {
    expect(reviewTranslation(request("Save"), "   ", review(false))).toStrictEqual(["empty"]);
  });
});

describe("countSharedTranslations", () => {
  it("counts messages whose text matches a different source, but not repeats of one source", () => {
    const requests = [request("Open", "a"), request("Launch", "b"), request("Save", "c"), request("Save", "d")];
    const messages = { a: "Öffnen", b: "öffnen ", c: "Speichern", d: "Speichern" };
    expect(countSharedTranslations(requests, messages)).toBe(2);
  });
});

describe("translateLocale review", () => {
  it("rejects a dropped placeholder and a leaked source, and flags shared outputs, when validation is on", async () => {
    const result = await translateLocale({
      locale: "de",
      previous: emptyLocaleFile(),
      provider: provider({ a: "Willkommen zurück", b: "Settings", c: "Öffnen", d: "Öffnen" }),
      requests: [
        request("Welcome back, {username}", "a"),
        request("Settings", "b"),
        request("Open", "c"),
        request("Launch", "d"),
      ],
      sourceLocale: "en",
      validation: true,
    });
    expect(result.file.messages).toStrictEqual({ c: "Öffnen", d: "Öffnen" });
    expect(result.rejected).toStrictEqual({ "missing {username}": 1, "source text left as is": 1 });
    expect(result.flagged).toBe(2);
  });
});
