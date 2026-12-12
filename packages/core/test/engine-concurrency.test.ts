import { mapWithConcurrency } from "../src/core/concurrency.js";

describe("mapWithConcurrency", () => {
  it("runs at most the given number of tasks at once", async () => {
    let active = 0;
    let peak = 0;
    const results = await mapWithConcurrency([1, 2, 3, 4, 5], 2, async (n) => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((resolve) => {
        setTimeout(resolve, 5);
      });
      active--;
      return n * 10;
    });
    expect(peak).toBe(2);
    expect(results).toStrictEqual([
      { status: "fulfilled", value: 10 },
      { status: "fulfilled", value: 20 },
      { status: "fulfilled", value: 30 },
      { status: "fulfilled", value: 40 },
      { status: "fulfilled", value: 50 },
    ]);
  });

  it("keeps going after a failure and reports it as rejected in place", async () => {
    const tasks: Record<string, () => Promise<string>> = {
      a: () => Promise.resolve("A"),
      b: () => Promise.reject(new Error("nope")),
      c: () => Promise.resolve("C"),
    };
    const results = await mapWithConcurrency(["a", "b", "c"], 1, (item) => tasks[item]());
    expect(results[0]).toStrictEqual({ status: "fulfilled", value: "A" });
    expect(results[1]).toMatchObject({ status: "rejected" });
    expect(results[2]).toStrictEqual({ status: "fulfilled", value: "C" });
  });

  it("returns an empty result for no items and treats a non-positive limit as one", async () => {
    await expect(mapWithConcurrency([], 4, () => Promise.resolve(1))).resolves.toStrictEqual([]);
    const task = vi.fn<(n: number) => Promise<number>>((n) => Promise.resolve(n));
    await expect(mapWithConcurrency([1, 2], 0, task)).resolves.toStrictEqual([
      { status: "fulfilled", value: 1 },
      { status: "fulfilled", value: 2 },
    ]);
  });
});

describe("mapWithConcurrency limits", () => {
  it("normalizes NaN, infinity and fractional values", async () => {
    for (const limit of [Number.NaN, Number.POSITIVE_INFINITY, 1.8]) {
      let active = 0;
      let peak = 0;
      await mapWithConcurrency([1, 2, 3], limit, async (value) => {
        active++;
        peak = Math.max(peak, active);
        await Promise.resolve();
        active--;
        return value;
      });
      expect(peak).toBe(1);
    }
  });
});
