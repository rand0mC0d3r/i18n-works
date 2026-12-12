import { stat } from "node:fs/promises";

/**
 * A parsed file kept until its on-disk stamp changes. Cached values are shared, so callers must not mutate them.
 * `written` marks a value this process saved, whose text is exactly what is on disk.
 */
interface Cached<T> {
  stamp: string;
  value: T;
  written: boolean;
}

/** Changes whenever the file is replaced or edited; undefined when the file does not exist. */
async function stampOf(file: string): Promise<string | undefined> {
  try {
    const info = await stat(file);
    return `${info.mtimeMs}:${info.ctimeMs}:${info.size}`;
  } catch {
    return undefined;
  }
}

/** Keeps parsed files by path, reusing an entry while its on-disk stamp is unchanged. */
export class StampCache<T> {
  private readonly entries = new Map<string, Cached<T>>();

  /**
   * True when this process last saved an equal value and the file has not changed since, so saving again would change
   * nothing.
   */
  public async holds(file: string, value: T, same: (a: T, b: T) => boolean): Promise<boolean> {
    const cached = this.entries.get(file);
    if (cached?.written !== true || !same(cached.value, value)) return false;
    return (await stampOf(file)) === cached.stamp;
  }

  /** Returns the cached value while the file's stamp is unchanged; otherwise loads the file again. */
  public async read(file: string, load: () => Promise<T>): Promise<T> {
    const stamp = await stampOf(file);
    const cached = this.entries.get(file);
    if (stamp !== undefined && cached?.stamp === stamp) return cached.value;
    const value = await load();
    if (stamp !== undefined) this.entries.set(file, { stamp, value, written: false });
    return value;
  }

  /** Saves the file, then caches the value under the stamp the save produced. */
  public async write(file: string, value: T, save: () => Promise<void>): Promise<void> {
    await save();
    const stamp = await stampOf(file);
    if (stamp !== undefined) this.entries.set(file, { stamp, value, written: true });
  }
}
