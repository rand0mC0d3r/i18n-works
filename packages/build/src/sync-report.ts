import { CONFIG_FILE_NAME, pluginMessage } from "@i18n-works/core";
import type { buildCatalogs } from "@i18n-works/core";

export type BuildResult = Awaited<ReturnType<typeof buildCatalogs>>;

/** Sink for build-time messages. Vite's logger and the plugin context's `info`/`warn`/`error` both satisfy this shape. */
export interface Reporter {
  error: (message: string) => void;
  info: (message: string) => void;
  warn: (message: string) => void;
}

/** Builds a reporter from any logger with `error`, `info` and `warn`, such as Vite's logger. */
export const reporterFor = (logger: Reporter): Reporter => ({
  error: (m) => logger.error(m),
  info: (m) => logger.info(m),
  warn: (m) => logger.warn(m),
});

/** Logs the per-locale outcome of a build: missing providers, untranslated and failed messages. */
export function reportLocales(
  report: Reporter,
  result: BuildResult,
  hasProvider: boolean,
  failOnMissingProvider: boolean | undefined,
): void {
  for (const [locale, translation] of result.locales) {
    if (translation.requested > 0 && !hasProvider && failOnMissingProvider === true) {
      report.error(
        `Missing ${translation.requested} ${locale} translations and no provider is configured. Add a provider to ${CONFIG_FILE_NAME}, for example provider: hosted(HostedService.OpenAI, apiKey), or set failOnMissingProvider to false.`,
      );
    }
    if (translation.untranslated) {
      const log = hasProvider ? report.warn : report.info;
      const hint = hasProvider ? "" : ` No provider is configured; add one to ${CONFIG_FILE_NAME} to translate them.`;
      log(
        pluginMessage(
          `${translation.untranslated} ${locale} messages have no translation and fall back to the source text.${hint}`,
        ),
      );
    }
    const rejections = Object.entries(translation.rejected);
    if (rejections.length > 0) {
      const reasons = rejections.map(([reason, count]) => `${reason} (${count})`).join(", ");
      report.warn(
        pluginMessage(
          `${locale} translations were rejected: ${reasons}. They will be requested again on the next build.`,
        ),
      );
    }
    if (translation.flagged > 0) {
      report.warn(
        pluginMessage(
          `${translation.flagged} ${locale} translations share their text with a different message. Check them in the locale file.`,
        ),
      );
    }
    if (translation.failed) {
      report.warn(
        pluginMessage(
          `${translation.failed} ${locale} translation batches failed (${translation.failure}); they will be requested again on the next build.`,
        ),
      );
    }
  }
}
