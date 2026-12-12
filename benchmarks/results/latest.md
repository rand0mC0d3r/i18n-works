# i18n Benchmark Report

Generated: 2026-12-12T10:28:04.789Z
Machine: WIN-0B83DDORMHE (unknown, 12 CPUs, 7.63 GB RAM)
Runtime: Bun 1.4.5 / Node 26.12.1

## Projects

| Project      | Package                | Version       | Scope     | Status       |
| ------------ | ---------------------- | ------------- | --------- | ------------ |
| i18n-works   | `i18n-works`           | not installed | compiler  | available    |
| i18next      | `i18next`              | 27.2.12       | runtime   | available    |
| react-intl   | `react-intl`           | 12.2.3        | framework | available    |
| vue-i18n     | `vue-i18n`             | 11.4.29       | framework | available    |
| Lingui       | `@lingui/core`         | 6.13.0        | compiler  | available    |
| next-intl    | `next-intl`            | 4.17.2        | framework | compare-only |
| Paraglide JS | `@inlang/paraglide-js` | 3.5.1         | compiler  | compare-only |

## Scenarios

| Category   | Project      | Scenario                    |    Median |       p95 | CPU median | Heap delta median |
| ---------- | ------------ | --------------------------- | --------: | --------: | ---------: | ----------------: |
| extraction | i18n-works   | source extraction           |  23.78 ms |  27.34 ms |   25.15 ms |              0 KB |
| registry   | i18n-works   | registry reconciliation     |  13.36 ms |  54.29 ms |   13.36 ms |        -159.38 KB |
| runtime    | i18n-works   | stable hot-set formatting   |   0.09 ms |   0.91 ms |    0.09 ms |              0 KB |
| runtime    | i18next      | stable hot-set formatting   |   1.29 ms |    5.4 ms |    1.28 ms |              0 KB |
| runtime    | react-intl   | stable hot-set formatting   |   0.38 ms |   1.62 ms |    0.38 ms |              0 KB |
| runtime    | vue-i18n     | stable hot-set formatting   |   0.74 ms |   6.77 ms |    0.74 ms |              0 KB |
| runtime    | Lingui       | stable hot-set formatting   |   0.81 ms |   3.42 ms |    0.81 ms |              0 KB |
| package    | i18n-works   | installed package directory |   3.46 KB |   3.46 KB |       0 ms |              0 KB |
| package    | i18next      | installed package directory | 619.54 KB | 619.54 KB |       0 ms |              0 KB |
| package    | react-intl   | installed package directory | 193.91 KB | 193.91 KB |       0 ms |              0 KB |
| package    | vue-i18n     | installed package directory |   1.85 MB |   1.85 MB |       0 ms |              0 KB |
| package    | Lingui       | installed package directory |  43.32 KB |  43.32 KB |       0 ms |              0 KB |
| package    | next-intl    | installed package directory | 284.13 KB | 284.13 KB |       0 ms |              0 KB |
| package    | Paraglide JS | installed package directory |   4.61 MB |   4.61 MB |       0 ms |              0 KB |

## Comparison notes

- Times are medians; rerun with at least 10 iterations.
- Package directory sizes are not production bundle sizes.
- next-intl and Paraglide JS require application-specific compilation and are recorded as compare-only.
