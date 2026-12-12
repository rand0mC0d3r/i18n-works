# Reusable i18n benchmarks

Run the benchmark suite repeatedly:

```sh
bun run benchmark
```

Tune the workload:

```sh
bun run benchmark --iterations 20 --warmup 5 --fixture-size 5000
```

Choose report paths:

```sh
bun run benchmark --json benchmarks/results/run.json --markdown benchmarks/results/run.md
```

The suite reports source extraction, registry reconciliation, runtime formatting, and installed package directory sizes.
It includes i18n-works, i18next, react-intl, vue-i18n, Lingui, next-intl, and Paraglide JS. next-intl and Paraglide JS are
compare-only because their application-specific generated/compiled runtime setup is not equivalent to a shared package
fixture.

Repeated runs should use the same Node/Bun version, hardware, iteration count, warmup count, and fixture size. Package
directory sizes are informational and must not be interpreted as production bundle sizes.
