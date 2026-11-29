# Versioned checkpoints and deterministic sessions

sealCheckpoint/openCheckpoint wrap detached JSON-compatible state with explicit kind, integer schema version and canonical SHA-256 fingerprint. Integrity detects accidental changes, not maliciously re-signed content; never treat hashes as authentication. Versions must match; consumer owns explicit migrations, storage, size limits and compatibility. No filesystem writes or automatic save location.

SimulationSession supports incremental execution, state views, checkpoint/resume with exact RNG and tick restoration. Adapter provides id/version, create, step, done and optional invariant. State must be plain finite JSON. Step works on a clone and separate RNG; invalid or throwing transitions do not publish state or RNG. Callbacks must be trusted, deterministic, synchronous and side-effect-free; external side effects cannot be rolled back. Clone/hash validation costs scale with state size; use the existing runTrial for high-throughput workloads or adapter-specific packed state for large games.

AgentClock checkpoint stores scheduled task IDs, due times, interval, order and simulation tick (including overdue tasks). Restore requires trusted resolver(id) returning the original task callback; closures are not serialized. GranularLattice saves material cells, shape, tick and RNG. IndividualLearning saves private estimates, configuration, RNG and outstanding reward receipt. These are versioned JSON snapshots, not compressed binary saves. Keep them world-side; don't expose private checkpoints to other agents. A complete game save still needs all world state, policies, observations, pending jobs and other components captured at a consistent boundary.

    node --test tests/checkpoint.test.mjs
