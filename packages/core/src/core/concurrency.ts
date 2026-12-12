function normalizeConcurrency(limit: number): number {
  return Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : 1;
}

/**
 * Caps how many tasks run at once across every caller that shares the instance. Slots are handed directly to the next
 * waiter on release, so a waiter cannot be overtaken by a newcomer.
 */
export class Semaphore {
  private available: number;
  private waiterIndex = 0;
  private readonly waiters: (() => void)[] = [];

  public constructor(limit: number) {
    this.available = normalizeConcurrency(limit);
  }

  /** Runs `task` once a slot is free, and releases the slot when it settles. */
  public async run<R>(task: () => Promise<R>): Promise<R> {
    await this.acquire();
    try {
      return await task();
    } finally {
      this.release();
    }
  }

  private acquire(): Promise<void> {
    if (this.available > 0) {
      this.available--;
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.waiters.push(resolve);
    });
  }

  private release(): void {
    if (this.waiterIndex >= this.waiters.length) {
      this.available++;
      return;
    }
    const next = this.waiters[this.waiterIndex++];
    if (this.waiterIndex === this.waiters.length) {
      this.waiters.length = 0;
      this.waiterIndex = 0;
    }
    next();
  }
}

/**
 * Runs `task` for every item with at most `limit` tasks in flight. Unlike Promise.all, one failure does not stop the
 * others, so callers can keep the successful results and decide what to do with the failures.
 */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  task: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results = Array.from<PromiseSettledResult<R>>({ length: items.length });
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < items.length) {
      const index = next++;
      try {
        results[index] = { status: "fulfilled", value: await task(items[index]) };
      } catch (error) {
        results[index] = { reason: error, status: "rejected" };
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(normalizeConcurrency(limit), items.length) }, worker));
  return results;
}
