import { readFile } from "node:fs/promises";

import { extractMessages, transformSource } from "@i18n-works/compiler";
import type { ExtractedMessage, LocaleFile, ResolvedMessage } from "@i18n-works/core";
import { formatAutoPluralMessage, formatMessage } from "@i18n-works/runtime";

import type { PipelinePreviewData } from "../scripts/previews/pipeline-preview";
import {
  generatePipelinePreviewData,
  PIPELINE_LOCALES,
  PIPELINE_SOURCE_CODE,
  PIPELINE_SOURCE_FILE,
  PIPELINE_TEST_COUNTS,
  pipelinePreviewJsonPath,
} from "../scripts/previews/pipeline-preview";

const TRANSLATED_LOCALES = ["de", "fr", "es", "ja"] as const;

function resolveFromCatalog(
  extracted: ExtractedMessage[],
  parsed: LocaleFile,
  sourceTable: Record<string, string>,
  locale: string,
): ResolvedMessage[] {
  const ids = Object.keys(parsed.messages);
  const resolved: ResolvedMessage[] = [];
  for (const message of extracted) {
    const matchId = ids.find((id) => sourceTable[id] === message.source);
    if (matchId === undefined) throw new Error(`Missing ID for "${message.source}" in ${locale}`);
    resolved.push({ ...message, id: matchId });
  }
  return resolved;
}

function filesTemplateFor(parsed: LocaleFile, locale: string): string {
  const filesId = Object.keys(parsed.sources).find((id) => parsed.sources[id] === "{count} files");
  if (filesId === undefined) throw new Error(`Missing "{count} files" ID in ${locale}`);
  return parsed.messages[filesId];
}

describe("homepage preview snapshot and output stages", () => {
  it("matches the committed documentation/src/data/pipeline-preview.json snapshot", async () => {
    const generated = await generatePipelinePreviewData();
    const committed = JSON.parse(await readFile(pipelinePreviewJsonPath(), "utf8")) as PipelinePreviewData;
    expect(committed).toStrictEqual(generated);
  });

  it("distinguishes intermediate transformed TSX from final JS output for build and runtime", async () => {
    const generated = await generatePipelinePreviewData();
    for (const locale of PIPELINE_LOCALES) {
      const entry = generated.locales[locale];
      expect(entry.build.tsx).toContain('from "@i18n-works/runtime"');
      expect(entry.build.tsx).toContain('import { t, tt } from "virtual:i18n-works";');
      expect(entry.build.tsx).toContain("__i18nWorksFormat(");
      expect(entry.build.tsx).toContain("__i18nWorksFormatAutoPlural(");
      expect(entry.build.tsx).not.toContain("__i18nWorksT(");

      expect(entry.build.js).toContain('from "@i18n-works/runtime"');
      expect(entry.build.js).not.toContain('from "virtual:i18n-works"');
      expect(entry.build.js).not.toContain("{ count: number }");
      expect(entry.build.js).toContain('jsxs("header"');

      expect(entry.runtime.tsx).toContain('import { lookup as __i18nWorksT } from "virtual:i18n-works";');
      expect(entry.runtime.tsx).toContain(
        'import { lookupAutoPlural as __i18nWorksLookupAutoPlural } from "virtual:i18n-works";',
      );
      expect(entry.runtime.tsx).toContain('import { t, tt } from "virtual:i18n-works";');

      expect(entry.runtime.js).toContain('import { lookup as __i18nWorksT } from "virtual:i18n-works";');
      expect(entry.runtime.js).toContain(
        'import { lookupAutoPlural as __i18nWorksLookupAutoPlural } from "virtual:i18n-works";',
      );
      expect(entry.runtime.js).not.toContain("import { t, tt }");
      expect(entry.runtime.js).not.toContain("{ count: number }");
      expect(entry.runtime.js).toContain('jsxs("header"');
    }
  });
});

describe("homepage preview catalogues", () => {
  it("produces valid translated LocaleFile structures matching transformSource", async () => {
    const generated = await generatePipelinePreviewData();
    const extracted = extractMessages(PIPELINE_SOURCE_CODE, PIPELINE_SOURCE_FILE);

    for (const locale of TRANSLATED_LOCALES) {
      const entry = generated.locales[locale];
      const parsed = JSON.parse(entry.catalogJson) as LocaleFile;
      const ids = Object.keys(parsed.messages);
      expect(entry.catalogPath).toBe(`.i18n-works/locales/${locale}.json`);
      expect(ids).toHaveLength(4);
      expect(Object.keys(parsed.sources).toSorted()).toStrictEqual(ids.toSorted());

      const resolved = resolveFromCatalog(extracted, parsed, parsed.sources, locale);
      expect(entry.build.tsx).toBe(
        transformSource(
          PIPELINE_SOURCE_CODE,
          PIPELINE_SOURCE_FILE,
          resolved,
          locale,
          parsed.messages,
          false,
          "en",
          false,
        ).code.trimEnd(),
      );
      expect(entry.runtime.tsx).toBe(
        transformSource(
          PIPELINE_SOURCE_CODE,
          PIPELINE_SOURCE_FILE,
          resolved,
          locale,
          parsed.messages,
          true,
          "en",
          false,
        ).code.trimEnd(),
      );
    }
  });
});

describe("homepage preview source-locale catalogue", () => {
  it("produces the source-locale LocaleFile structure matching transformSource", async () => {
    const generated = await generatePipelinePreviewData();
    const extracted = extractMessages(PIPELINE_SOURCE_CODE, PIPELINE_SOURCE_FILE);
    const entry = generated.locales.en;
    const parsed = JSON.parse(entry.catalogJson) as LocaleFile;

    expect(entry.catalogPath).toBe(".i18n-works/locales/en.json");
    expect(Object.keys(parsed.messages)).toHaveLength(4);
    expect(parsed.sources).toStrictEqual({});

    const resolved = resolveFromCatalog(extracted, parsed, parsed.messages, "en");
    expect(entry.build.tsx).toBe(
      transformSource(
        PIPELINE_SOURCE_CODE,
        PIPELINE_SOURCE_FILE,
        resolved,
        "en",
        parsed.messages,
        false,
        "en",
        false,
      ).code.trimEnd(),
    );
    expect(entry.runtime.tsx).toBe(
      transformSource(
        PIPELINE_SOURCE_CODE,
        PIPELINE_SOURCE_FILE,
        resolved,
        "en",
        parsed.messages,
        true,
        "en",
        false,
      ).code.trimEnd(),
    );
  });
});

describe("homepage preview plural counts", () => {
  it("formats counts 0, 1, 2, and 100 accurately across translated locales", async () => {
    const generated = await generatePipelinePreviewData();
    const expected: Record<(typeof TRANSLATED_LOCALES)[number], Record<number, string>> = {
      de: { 0: "Keine Dateien", 1: "1 Datei", 2: "2 Dateien", 100: "100 Dateien" },
      es: { 0: "Sin archivos", 1: "1 archivo", 2: "2 archivos", 100: "100 archivos" },
      fr: { 0: "Aucun fichier", 1: "1 fichier", 2: "2 fichiers", 100: "100 fichiers" },
      ja: { 0: "0 件のファイル", 1: "1 件のファイル", 2: "2 件のファイル", 100: "100 件のファイル" },
    };

    for (const locale of TRANSLATED_LOCALES) {
      const entry = generated.locales[locale];
      const parsed = JSON.parse(entry.catalogJson) as LocaleFile;
      const template = filesTemplateFor(parsed, locale);

      for (const count of PIPELINE_TEST_COUNTS) {
        expect(entry.rendered.filesSamples[String(count)]).toBe(expected[locale][count]);
        expect(formatMessage(template, locale, { count })).toBe(expected[locale][count]);
      }
    }
  });

  it("formats counts 0, 1, 2, and 100 accurately for the source locale", async () => {
    const generated = await generatePipelinePreviewData();
    const entry = generated.locales.en;
    const expected: Record<number, string> = { 0: "No files", 1: "1 file", 2: "2 files", 100: "100 files" };

    for (const count of PIPELINE_TEST_COUNTS) {
      expect(entry.rendered.filesSamples[String(count)]).toBe(expected[count]);
      expect(formatAutoPluralMessage("{count} files", "en", { count })).toBe(expected[count]);
    }
  });
});
