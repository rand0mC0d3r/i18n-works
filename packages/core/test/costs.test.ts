import { estimateCost, logUnreportedUsage, logUsage } from "../src/costs.js";
import type { UsageReport } from "../src/types.js";

const report = (overrides: Partial<UsageReport> = {}): UsageReport => ({
  ids: ["a", "b"],
  inputTokens: 1_000_000,
  model: "gpt-4.1-mini",
  outputTokens: 500_000,
  provider: "openai",
  ...overrides,
});

describe("estimateCost", () => {
  it("prices input and output tokens per million from the built-in table", () => {
    // Gpt-4.1-mini: $0.40 per million input tokens and $1.60 per million output tokens.
    expect(estimateCost(report())).toBeCloseTo(0.4 + 0.8, 10);
  });

  it("returns undefined for a model without a built-in price", () => {
    expect(estimateCost(report({ model: "unknown-model" }))).toBeUndefined();
  });

  it("returns undefined for a provider without a built-in price, such as Gemini", () => {
    expect(estimateCost(report({ model: "gemini-3.5-flash-lite", provider: "gemini" }))).toBeUndefined();
  });

  it("returns undefined when the provider did not report token counts", () => {
    expect(estimateCost(report({ inputTokens: undefined }))).toBeUndefined();
    expect(estimateCost(report({ outputTokens: undefined }))).toBeUndefined();
  });
});

const withTty = (isTTY: boolean, run: () => void): void => {
  const descriptor = Object.getOwnPropertyDescriptor(process.stdout, "isTTY");
  Object.defineProperty(process.stdout, "isTTY", { configurable: true, value: isTTY });
  try {
    run();
  } finally {
    if (descriptor) Object.defineProperty(process.stdout, "isTTY", descriptor);
    else Reflect.deleteProperty(process.stdout, "isTTY");
  }
};

describe("logUsage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("logs the locale pair, the message IDs, the provider, the model, the tokens and the cost", () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    withTty(false, () => logUsage("en", "de", report(), 2, 10));

    expect(log).toHaveBeenCalledTimes(1);
    const line = String(log.mock.calls[0][0]);
    expect(line).toContain("costs]");
    expect(line).toContain(
      "en -> de | gpt-4.1-mini | progress 2 out of 10 | $1.200000",
    );
    expect(line).not.toContain("ids:");
    expect(line).not.toContain("\u001B[");
  });

  it("uses singular 'message' for one item and omits the ids line when empty", () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    withTty(false, () => {
      logUsage("en", "de", report({ ids: ["only"] }), 1, 1);
      logUsage("en", "de", report({ ids: [] }), 0, 0);
    });

    const single = String(log.mock.calls[0][0]);
    expect(single).toContain("en -> de | gpt-4.1-mini | progress 1 out of 1");
    expect(single).not.toContain("ids:");

    const empty = String(log.mock.calls[1][0]);
    expect(empty).toContain("en -> de | gpt-4.1-mini | progress 0 out of 0");
    expect(empty).not.toContain("ids:");
  });

  it("says the cost is unknown for a model without a price", () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    withTty(false, () => logUsage("en", "de", report({ model: "unknown-model" }), 2, 10));

    const line = String(log.mock.calls[0][0]);
    expect(line).toContain("unknown-model");
    expect(line).toContain("cost unknown");
  });
});

describe("logUsage fallbacks", () => {
  afterEach(() => vi.restoreAllMocks());

  it("names the service in place of the price family when one is given", () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    withTty(false, () => logUsage("en", "de", report({ service: "mistral" }), 2, 10));

    const line = String(log.mock.calls[0][0]);
    expect(line).toContain("gpt-4.1-mini");
    expect(line).toContain("$1.200000");
  });

  it("says the tokens were not reported when the provider sent no counts", () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    withTty(false, () => logUsage("en", "de", report({ outputTokens: undefined }), 2, 10));

    const line = String(log.mock.calls[0][0]);
    expect(line).toContain("progress 2 out of 10");
    expect(line).toContain("cost unknown");
  });
});

describe("logUsage colors", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("colors output with ANSI codes on a TTY unless NO_COLOR or TERM=dumb is set", () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    vi.stubEnv("NO_COLOR", "");
    vi.stubEnv("TERM", "xterm-256color");

    withTty(true, () => {
      logUsage("en", "de", report(), 2, 10);
      logUsage("en", "de", report({ model: "unknown-model" }), 2, 10);
    });

    const known = String(log.mock.calls[0][0]);
    expect(known).toContain("\u001B[36m[i18n-works][costs]\u001B[39m");
    expect(known).toContain("\u001B[1men -> de\u001B[22m");
    expect(known).toContain("\u001B[35mgpt-4.1-mini\u001B[39m");
    expect(known).toContain("\u001B[1;32m$1.200000\u001B[22;39m");

    const unknown = String(log.mock.calls[1][0]);
    expect(unknown).toContain("\u001B[1;33mcost unknown\u001B[22;39m");

    vi.stubEnv("NO_COLOR", "1");
    withTty(true, () => logUsage("en", "de", report(), 2, 10));
    expect(String(log.mock.calls[2][0])).not.toContain("\u001B[");

    vi.stubEnv("NO_COLOR", "");
    vi.stubEnv("TERM", "dumb");
    withTty(true, () => logUsage("en", "de", report(), 2, 10));
    expect(String(log.mock.calls[3][0])).not.toContain("\u001B[");
  });
});

describe("logUnreportedUsage", () => {
  afterEach(() => vi.restoreAllMocks());

  it("logs the message count and says the cost is unknown", () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);

    withTty(false, () => logUnreportedUsage("en", "fr", 3, 10));

    const line = String(log.mock.calls[0][0]);
    expect(line).toContain("en -> fr | progress 3 out of 10 | provider reported no usage | cost unknown");
  });
});
