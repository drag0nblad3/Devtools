# Performance regression gates

Compare equivalent reports with explicit case, workload, engine and configuration identities. Metrics must be finite nonnegative numbers; missing values and mismatched identities are errors. For lower/higher/equal direction, allowable deviation is max(relative * baseline, absolute). Optional hard limit is a ceiling (lower), floor (higher), or target (equal, with the same tolerance). Timing rules require a matching hardware label, but labels alone do not prove equivalence. Keep raw reports, record engine/build/hardware/seed/settings, warm up and repeat runs; compare medians and tail percentiles separately.

    node bin/regression.mjs BASELINE.json CURRENT.json RULES.json
    node bin/routing-gate.mjs

The routing gate checks exact route cost and reproducible node expansion counts, cache hits and spatial candidates, not elapsed time. It uses synthetic fixtures with intentionally known expectations. Do not relax a threshold without investigating and documenting why. Timing budgets should be measured on representative hardware, not enforced from shared-runner wall-clock noise. Profile full scenarios separately; microbenchmarks are not a substitute for user experience.

Rules example: [{"metric":"expanded","relative":0.05,"direction":"lower"},{"metric":"cost","direction":"equal","absolute":0.000001}]. Timing rules may use kind:"timing". No automatic baseline updates.

Use the [repeatable benchmark runner](benchmark-suite.md) to generate compatible synthetic workload reports with warmups and deterministic hash validation.
