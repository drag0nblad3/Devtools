# Parallel deterministic playtests

runParallel accepts the path of a trusted local ESM adapter exporting the same default adapter object used by runBatch, seed list, worker count (1–8), per-worker wall-clock timeout and trialOptions. It partitions seeds deterministically, executes independent trials in real Node worker threads, restores input order and uses the same metric aggregation as serial batches. It never sends function source or evaluates strings. Worker timeout/error rejects the batch and terminates remaining workers; a normal trial's invariant failure or step limit remains a reported trial result. A malicious adapter is not sandboxed; use trusted code and bounded workloads. Worker globals are isolated but adapters must not depend on shared mutable state, file writes, timing or unseeded randomness.

    node --test tests/parallel-simulation.test.mjs
    node bin/parallel-bench.mjs

The fixture checks serial/parallel parity including hashes, traces, metrics and seed order. Startup and serialization can dominate small workloads, so benchmark realistic campaigns before choosing a worker count. This is Node offline simulation, not Godot scene-tree parallelism. No universal speedup implied.
