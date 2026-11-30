# Repeatable benchmark runner

Run existing synthetic workloads using a common report schema compatible with regression.mjs:

    node bin/benchmark.mjs list
    node bin/benchmark.mjs run scheduler "my-device-node-release" 2 10 > scheduler.json
    node bin/benchmark.mjs run local-exchange "my-device-node-release" 2 10 > exchange.json

The runner uses one synchronous process, explicit warmup and measured repetition counts, monotonic elapsed milliseconds, and requires identical state fingerprints and deterministic metrics for every run (including warmups). Invalid or divergent runs fail instead of being silently dropped. Results include raw measured samples and median, p95, p99, min/max/mean, plus deterministic work metrics. Timing includes workload construction and teardown; validation of the returned hash/metrics is outside the measured scope, but hashing performed by the workload is included. Use the existing regression gate to compare matching case/workload/engine/configuration identities and timing hardware labels. Never compare reports from different devices or change workloads without updating the identity. The hardware label is caller supplied, not proof of equivalence. These Node fixtures are synthetic, not Godot/Android frame-time measurements. No automatic baseline changes or timing thresholds are imposed in CI. Consumer workloads can supply trusted synchronous benchmark specs with stable hashes and nonnegative finite numeric metrics.

    node --test tests/benchmark-suite.test.mjs
