// Node-side validation for JSON files, provider replies and plugin options. Nothing here may be imported by the runtime
// Module, which is embedded via toString().

/** One step in the path to a value: an object key or an array index. */
type PathKey = number | string;

/** A problem found while checking a value. `path` is empty when the root value itself is wrong. */
interface Issue {
  readonly message: string;
  readonly path: readonly PathKey[];
}

export type Result<T> =
  { readonly issues: readonly Issue[]; readonly ok: false } | { readonly ok: true; readonly value: T };

// Returned by a failed check. A separate marker keeps `undefined` usable as a valid value.
const FAILED: unique symbol = Symbol("failed");
type Checked<T> = T | typeof FAILED;

export interface Schema<T> {
  /**
   * Returns the value to keep, or appends issues and returns `FAILED`. Issue paths are relative to `value`; the parent
   * adds its key to them only when a child fails, so passing values does not allocate.
   */
  readonly check: (value: unknown, issues: Issue[]) => Checked<T>;
  /** Completes the sentence "must be ..." in issue messages. */
  readonly expected: string;
  /** Set by `optional` on object keys that may be absent. A present key is still checked. */
  readonly optional?: boolean;
}

const fail = (issues: Issue[], message: string): typeof FAILED => {
  issues.push({ message, path: [] });
  return FAILED;
};

/** Runs a child check and prefixes the issues it recorded with `key`. */
const checkAt = <T>(schema: Schema<T>, value: unknown, key: PathKey, issues: Issue[]): Checked<T> => {
  const start = issues.length;
  const checked = schema.check(value, issues);
  if (checked === FAILED) {
    for (let i = start; i < issues.length; i++) {
      issues[i] = { message: issues[i].message, path: [key, ...issues[i].path] };
    }
  }
  return checked;
};

const mustBe = (expected: string): string => `must be ${expected}`;

const primitive = <T>(expected: string, accepts: (value: unknown) => value is T): Schema<T> => ({
  check: (value, issues) => (accepts(value) ? value : fail(issues, mustBe(expected))),
  expected,
});

export const string = primitive("a string", (value): value is string => typeof value === "string");

/** Finite numbers only: `NaN` and `Infinity` are rejected. */
export const number = primitive(
  "a finite number",
  (value): value is number => typeof value === "number" && Number.isFinite(value),
);

export const boolean = primitive("a boolean", (value): value is boolean => typeof value === "boolean");

/** Any non-null object or function, arrays included. Only `null` and primitives are rejected. */
export const record = primitive(
  "an object",
  (value): value is Record<string, unknown> =>
    (typeof value === "object" && value !== null) || typeof value === "function",
);

export function literal<const V extends boolean | null | number | string | undefined>(expected: V): Schema<V> {
  const label = typeof expected === "string" ? JSON.stringify(expected) : String(expected);
  return primitive(label, (value): value is V => value === expected);
}

/** Applies `base`, then `predicate` to the value it kept. */
export function narrow<T>(base: Schema<T>, predicate: (value: T) => boolean, expected: string): Schema<T> {
  return {
    check: (value, issues): Checked<T> => {
      const checked = base.check(value, issues);
      if (checked === FAILED) return FAILED;
      return predicate(checked) ? checked : fail(issues, mustBe(expected));
    },
    expected,
  };
}

/** Checks every element, reporting each bad one at its index. */
export function array<T>(item: Schema<T>, { nonEmpty = false } = {}): Schema<T[]> {
  const expected = nonEmpty ? "a non-empty array" : "an array";
  return {
    check: (value, issues): Checked<T[]> => {
      if (!Array.isArray(value) || (nonEmpty && value.length === 0)) return fail(issues, mustBe(expected));
      let failed = false;
      const kept: T[] = [];
      for (const [index, element] of value.entries()) {
        const checked = checkAt(item, element, index, issues);
        if (checked === FAILED) failed = true;
        else kept.push(checked);
      }
      return failed ? FAILED : kept;
    },
    expected,
  };
}

/** Accepts the first alternative that matches. Issues from the alternatives are not reported, only the list of them. */
export function union<S extends Schema<unknown>[]>(...options: S): Schema<Infer<S[number]>> {
  const expected = options.map((option) => option.expected).join(" or ");
  return {
    check: (value, issues): Checked<Infer<S[number]>> => {
      for (const option of options) {
        const checked = option.check(value, []);
        if (checked !== FAILED) return checked as Infer<S[number]>;
      }
      return fail(issues, mustBe(expected));
    },
    expected,
  };
}

/** Marks an object key as possibly absent. An explicit `undefined` still has to match the schema. */
export function optional<T>(schema: Schema<T>): Schema<T> & { readonly optional: true } {
  return { ...schema, optional: true };
}

type Shape = Readonly<Record<string, Schema<unknown>>>;
type Infer<S> = S extends Schema<infer T> ? T : never;
type OptionalKey<S extends Shape> = { [K in keyof S]: S[K] extends { readonly optional: true } ? K : never }[keyof S];
export type ObjectOf<S extends Shape> = { [K in Exclude<keyof S, OptionalKey<S>>]: Infer<S[K]> } & {
  [K in OptionalKey<S>]?: Infer<S[K]>;
};

/**
 * Checks the listed keys. The result holds only those keys. `"reject"` also fails on keys the shape does not list; the
 * default drops them silently.
 */
export function object<S extends Shape>(shape: S, unknownKeys: "ignore" | "reject" = "ignore"): Schema<ObjectOf<S>> {
  const fields = Object.entries(shape);
  const known = new Set(Object.keys(shape));
  return {
    check: (value, issues): Checked<ObjectOf<S>> => {
      const input = record.check(value, issues);
      if (input === FAILED) return FAILED;
      let failed = false;
      const kept: Record<string, unknown> = {};
      for (const [key, field] of fields) {
        if (!Object.hasOwn(input, key)) {
          if (field.optional !== true) {
            issues.push({ message: "is required", path: [key] });
            failed = true;
          }
          continue;
        }
        const checked = checkAt(field, input[key], key, issues);
        if (checked === FAILED) failed = true;
        else kept[key] = checked;
      }
      if (unknownKeys === "reject") {
        for (const key of Object.keys(input)) {
          if (known.has(key)) continue;
          issues.push({ message: "is not a known key", path: [key] });
          failed = true;
        }
      }
      return failed ? FAILED : (kept as ObjectOf<S>);
    },
    expected: "an object",
  };
}

/** Checks `value` against `schema`. A failed result lists every issue found, not just the first. */
export function safeParse<T>(schema: Schema<T>, value: unknown): Result<T> {
  const issues: Issue[] = [];
  const checked = schema.check(value, issues);
  return checked === FAILED ? { issues, ok: false } : { ok: true, value: checked };
}
