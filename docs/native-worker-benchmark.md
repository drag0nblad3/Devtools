# Native worker crossover benchmark

    godot --headless --path godot-lab -s check_worker_benchmark.gd

Compare the same pure numeric kernel on the calling thread and 1, 2 or 4 persistent worker threads. Eight jobs per batch, three workload sizes (2,048 / 32,768 / 131,072 numeric values), 32 arithmetic iterations per value. Each configuration warms up once and records three raw samples and medians. The serial reference and every worker result must agree exactly. Worker timing includes input copy, dispatch, collection, output validation within the pool and a 100-microsecond polling sleep when incomplete; caller's reference comparison is excluded. Thread startup/shutdown, input construction and oracle creation are excluded in both. This is a blocking headless measurement of barrier latency, not a renderer test or a recommended game-loop polling pattern.

The worker kernel is deliberately uniform, with no scene access. Workloads with variable cost, frame latency, memory pressure or expensive scene publication require their own benchmark. Shared CI hardware and scheduling are uncontrolled; elapsed time is informational only. No timing thresholds or universal speedup claims. CI retains the raw log and prints compact rows. See general-workers.md and runtime-pipeline.md for safe integration.


## First verified measurements

Godot 4.5.1 shared Linux CI, revision 5546ecb8073b1489a580dad0445cc194602008d7, three measured runs per configuration, medians in milliseconds:

| Values per batch | Serial | 1 worker | 2 workers | 4 workers |
|---:|---:|---:|---:|---:|
| 2,048 | 0.938 | 1.131 | 0.979 | 0.688 |
| 32,768 | 14.855 | 15.932 | 8.878 | 7.930 |
| 131,072 | 59.849 | 66.135 | 35.133 | 30.584 |

All nine worker configurations exactly matched serial results. Four workers approximately halved the largest barrier latency on this runner; a single worker increased latency. A one-worker architecture can still help rendering responsiveness by moving work off the main thread. This benchmark does not measure that benefit. No Android timing, universal worker-count recommendation, or fixed speedup guarantee.

## Batch dispatch comparison

Run `godot --headless --path godot-lab -s check_worker_dispatch_benchmark.gd` to compare 128 small jobs (32 values each) submitted separately versus atomically as one batch, with one and four workers. Five measured repeats after warmup, alternating order. Dispatch time includes snapshot creation/copy and enqueue; barrier additionally includes mapping IDs, worker processing and result collection. Serial oracle checks every returned array outside the timed scope. Both modes use the same persistent pool for each worker count; timing is informational, with no fixed speed threshold. This measures the many-small-jobs case, not the cost of a full simulation phase.


Verified dispatch comparison at 4ecd782c66bda3fa24922c0199f6a36a1a875c97, median microseconds:

| Workers | Separate dispatch | Batch dispatch | Separate barrier | Batch barrier |
|---:|---:|---:|---:|---:|
| 1 | 1234 | 87 | 1863 | 1894 |
| 4 | 1491 | 115 | 2100 | 2497 |

Atomic batch submission greatly reduced caller submission latency; complete barrier latency did not improve in this fixture. Prefer atomic batches for predictable acceptance and reduced main-thread submission stalls, not a blanket throughput claim. All outputs matched.
