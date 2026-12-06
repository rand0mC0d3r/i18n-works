import { runCli } from "../../src/cli/run.js";

const cli = vi.hoisted(() => ({ runCli: vi.fn<() => Promise<number>>(() => Promise.resolve(0)) }));
vi.mock(import("../../src/cli/run.js"), () => ({ runCli: cli.runCli }));

describe("vite-i18n bin", () => {
  afterEach(() => {
    process.exitCode = undefined;
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("runs the command with the arguments after the program name and sets the exit code", async () => {
    const { argv } = process;
    process.argv = ["node", "vite-i18n", "browse", "--list", "--json"];
    vi.mocked(runCli).mockResolvedValueOnce(3);
    try {
      await import("../../src/cli/bin.js");
    } finally {
      process.argv = argv;
    }
    expect(runCli).toHaveBeenCalledWith(["browse", "--list", "--json"]);
    expect(process.exitCode).toBe(3);
  });
});
