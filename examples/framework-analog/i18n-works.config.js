// Deterministic fake provider: no network, output is predictable so the build can be checked.
const fake = {
  async translate({ messages, targetLocale }) {
    const prefix = targetLocale.toUpperCase();
    return Object.fromEntries(
      messages.map((message) => [
        message.id,
        message.autoPlural
          ? `{count, plural, one {${prefix} <# item>} other {${prefix} <# items>}}`
          : `${prefix} <${message.source}>`,
      ]),
    );
  },
};

export default {
  delivery: process.env.I18N_DELIVERY ?? "build",
  locales: ["en", "de"],
  provider: fake,
  sourceLocale: "en",
};
