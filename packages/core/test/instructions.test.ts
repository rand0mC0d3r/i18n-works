import { translateLocale } from "../src/core/translate.js";
import { emptyLocaleFile } from "../src/io/store.js";
import type { TranslationProvider } from "../src/types.js";

describe("translateLocale project instructions", () => {
  it("forwards project instructions unchanged to custom providers", async () => {
    const translate = vi.fn<TranslationProvider["translate"]>(() => Promise.resolve({ a: "Speichern" }));
    const provider: TranslationProvider = { translate };

    await translateLocale({
      guidance: "Keep brand names unchanged",
      instructions: "Use formal German address",
      locale: "de",
      previous: emptyLocaleFile(),
      provider,
      requests: [{ context: "", id: "a", source: "Save" }],
      sourceLocale: "en",
    });

    expect(translate.mock.calls[0][0]).toMatchObject({
      guidance: "Keep brand names unchanged",
      instructions: "Use formal German address",
      messages: [{ context: "", id: "a", source: "Save" }],
    });
  });
});
