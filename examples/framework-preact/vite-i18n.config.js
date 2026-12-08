// Deterministic fake provider: no network, output is predictable so the build can be checked.
const fake = {
  async translate({ targetLocale, messages }) {
    return Object.fromEntries(messages.map((m) => [m.id, `${targetLocale.toUpperCase()} <${m.source}>`]));
  },
};

export default {
  locales: ["en", "de"],
  sourceLocale: "en",
  delivery: process.env.I18N_DELIVERY ?? "build",
  provider: fake,
};
