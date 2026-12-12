import { emptyLocaleFile } from "@i18n-works/core";
import type { LocaleTranslation } from "@i18n-works/core";
import type { BuildResult, Reporter } from "@i18n-works/unplugin";
import { reporterFor, reportLocales } from "@i18n-works/unplugin";
import type { Mock } from "vitest";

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

  it("reports missing provider errors and failed batch warnings", () => {
    const report = reporter();
    reportLocales(report, resultFor(translation({ failed: 2, failure: "rate limited", requested: 3 })), false, true);
    expect(report.error).toHaveBeenCalledWith(expect.stringContaining("Missing 3 de translations"));
    expect(report.warn).toHaveBeenCalledWith(expect.stringContaining("2 de translation batches failed (rate limited)"));
  });
});

describe("reporterFor", () => {
  it("delegates error, info and warn calls to the underlying logger", () => {
    const logger = reporter();
    const wrapped = reporterFor(logger);
    wrapped.error("err");
    wrapped.info("inf");
    wrapped.warn("wrn");
    expect(logger.error).toHaveBeenCalledWith("err");
    expect(logger.info).toHaveBeenCalledWith("inf");
    expect(logger.warn).toHaveBeenCalledWith("wrn");
  });
});
