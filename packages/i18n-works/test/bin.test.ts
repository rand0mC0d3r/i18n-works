import { runCli } from "@i18n-works/cli";

const cli = vi.hoisted(() => ({ runCli: vi.fn<() => Promise<number>>(() => Promise.resolve(0)) }));
vi.mock(import("@i18n-works/cli"), () => ({ runCli: cli.runCli }));

describe("i18n-works bin", () => {
  afterEach(() => {
    process.exitCode = undefined;
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("runs the command with the arguments after the program name and sets the exit code", async () => {
    const { argv } = process;
    process.argv = ["node", "i18n-works", "browse", "--list", "--json"];
    vi.mocked(runCli).mockResolvedValueOnce(3);
    try {
      await import("../src/cli/bin.js");
    } finally {
      process.argv = argv;
    }
    expect(runCli).toHaveBeenCalledWith(["browse", "--list", "--json"]);
    expect(process.exitCode).toBe(3);
  });
});
