# Reusable background worker execution

runtime/numeric_worker_pool.gd runs multiple persistent Godot threads using a trusted, pure, thread-safe numeric Callable. Only PackedFloat64Array input and output cross the interface; input snapshots are detached. The queue is bounded across pending, active and completed jobs. Priority controls pending selection; revision changes invalidate queued/results and suppress active stale completions. Cancel active jobs discards results, not computation. Drain a bounded count; completion order is nondeterministic, so publish authoritative results in a consumer-defined order or use deterministic phase barriers. Explicit shutdown joins threads and can block until active kernels finish. Never use scene access, mutable shared data, unbounded callbacks, or stateful RandomNumberGenerator shared across workers. The kernel itself is trusted; Godot script errors cannot be reliably caught. No speed claim until representative hardware profiling.

parallelMap runs trusted local Node modules with default task(input) exports on persistent worker threads, dynamically dispatches uneven workloads and returns results in input order. Per-task errors are isolated; startup, protocol, timeout or worker crashes reject the batch and terminate siblings. Inputs/results must be structured-clone compatible. Do not load untrusted modules. No shared mutable simulation state or automatic integration with dependency graphs. Use existing parallel-simulation.mjs for seeded trial-specific reporting.

    node --test tests/parallel-map.test.mjs
    godot --headless --path godot-lab -s check_numeric_workers.gd

Run the [native worker crossover benchmark](native-worker-benchmark.md) to compare barrier latency with serial execution at varying batch sizes before adopting threading.

The numeric pool now coalesces semaphore signals: outstanding work notifications are bounded by available workers, not the number of discarded jobs. Completion wakes another worker if queued work remains. `stats()` includes `wake_pending`, `wake_peak` and `empty_wakes`. Cancellation and revision changes can still leave a bounded number of empty wakeups, and active work is not interrupted. A 5,000-iteration cancellation/revision stress fixture checks notification bounds and successful subsequent work. This is an operation-bound improvement, not a demonstrated device latency gain.
