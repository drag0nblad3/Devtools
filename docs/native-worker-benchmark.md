# Native worker crossover benchmark

    godot --headless --path godot-lab -s check_worker_benchmark.gd

Compare the same pure numeric kernel on the calling thread and 1, 2 or 4 persistent worker threads. Eight jobs per batch, three workload sizes (2,048 / 32,768 / 131,072 numeric values), 32 arithmetic iterations per value. Each configuration warms up once and records three raw samples and medians. The serial reference and every worker result must agree exactly. Worker timing includes input copy, dispatch, collection, output validation within the pool and a 100-microsecond polling sleep when incomplete; caller's reference comparison is excluded. Thread startup/shutdown, input construction and oracle creation are excluded in both. This is a blocking headless measurement of barrier latency, not a renderer test or a recommended game-loop polling pattern.

The worker kernel is deliberately uniform, with no scene access. Workloads with variable cost, frame latency, memory pressure or expensive scene publication require their own benchmark. Shared CI hardware and scheduling are uncontrolled; elapsed time is informational only. No timing thresholds or universal speedup claims. CI retains the raw log and prints compact rows. See general-workers.md and runtime-pipeline.md for safe integration.
