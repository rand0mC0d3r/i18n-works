---
title: Benchmarks
description: Re-run i18n-works microbenchmarks and compare runtime formatting and package size with competing libraries.
---

![Overview of the i18n-works microbenchmark suite measuring extraction, registry sync, runtime formatting against competing libraries, and package size](../../../assets/i18n-works/benchmarks.jpg)

The repository includes a reusable benchmark library for source extraction, registry reconciliation, runtime formatting and
installed package-directory size.

Run the default workload:

```bash
bun run benchmark
```

The default report is written to [benchmarks/results/latest.json](https://github.com/rand0mC0d3r/i18n-works/blob/main/benchmarks/results/latest.json)
and [benchmarks/results/latest.md](https://github.com/rand0mC0d3r/i18n-works/blob/main/benchmarks/results/latest.md).

Control the workload and output paths:

```bash
bun run benchmark --iterations 20 --warmup 5 --fixture-size 5000
bun run benchmark --json benchmarks/results/run.json --markdown benchmarks/results/run.md
```

The suite currently compares i18n-works with i18next, react-intl, vue-i18n and Lingui for runtime formatting. It includes
next-intl and Paraglide JS in the project and package inventory, but marks them as compare-only because their runtimes
are application-generated or framework-specific.

Use the same machine, runtime version, iteration count, warmup count and fixture size for comparisons. Report medians and
p95 values, not a single run. Package-directory size is not production bundle size.
