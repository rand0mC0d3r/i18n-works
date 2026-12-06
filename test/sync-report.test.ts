import type { Mock } from "vitest";

import type { LocaleTranslation } from "../src/core/translate.js";
import { emptyLocaleFile } from "../src/io/store.js";
import type { BuildResult } from "../src/sync-report.js";
import { reportLocales } from "../src/sync-report.js";
import type { Reporter } from "../src/sync.js";

const translation = (overrides: Partial<LocaleTranslation>): LocaleTranslation => ({
  calls: [],
  failed: 0,
  file: emptyLocaleFile(),
  flagged: 0,
  rejected: {},
  requested: 0,
  untranslated: 0,
  ...overrides,
});

const resultFor = (locale: LocaleTranslation): BuildResult =>
  ({ locales: new Map([["de", locale]]) }) as unknown as BuildResult;

const reporter = (): { [K in keyof Reporter]: Mock<Reporter[K]> } => ({
  error: vi.fn<Reporter["error"]>(),
  info: vi.fn<Reporter["info"]>(),
  warn: vi.fn<Reporter["warn"]>(),
});

describe("reportLocales validation results", () => {
  it("warns with each rejection reason and the count of flagged translations", () => {
    const report = reporter();
    reportLocales(
      report,
      resultFor(translation({ flagged: 2, rejected: { "length out of range": 3, "missing {username}": 1 } })),
      true,
      undefined,
    );
    expect(report.warn).toHaveBeenCalledWith(
      expect.stringContaining("de translations were rejected: length out of range (3), missing {username} (1)."),
    );
    expect(report.warn).toHaveBeenCalledWith(expect.stringContaining("2 de translations share their text"));
  });

  it("stays silent about validation when nothing was rejected or flagged", () => {
    const report = reporter();
    reportLocales(report, resultFor(translation({})), true, undefined);
    expect(report.warn).not.toHaveBeenCalled();
  });
});
