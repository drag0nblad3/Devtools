# Threaded simulation and presentation integration

Start with [native entities](native-entities.md), [general workers](general-workers.md), [numeric state](numeric-state.md), [runtime pipeline](runtime-pipeline.md), [simulation detail](simulation-detail.md).

Separate three responsibilities:

- Main-thread authority: entity table, actual actions, simulation revision, scene and physics access.
- Worker computation: copied PackedFloat64Array inputs, pure bounded numeric kernels, no scene access, no shared mutable RNG.
- Presentation: latest two complete position snapshots, interpolate by fixed-step alpha; do not feed interpolated positions into physics.

Use check_runtime_pipeline.gd as the executable upstream reference. It creates 1,000 entities, submits independent partitions to three persistent workers, reorders by stable ID, checks against a serial oracle and commits one revision-checked batch. The fixture waits at a barrier; production UI should poll without blocking and continue displaying a completed snapshot.

Design a consumer phase state machine (idle / submitted / collecting / ready / failed). At submission retain revision, job IDs and target tick. Reject refused submissions and partial/failing results; drain all results, reject unknown IDs, check expected lengths and finite values. At publication, compare revision again, combine in stable order, atomically write and publish. If authority changes mid-flight, set_revision and discard the speculative phase. Do not advance authoritative tick on partial publication. Cancellation discards active results, not necessarily active computation; shutdown joins kernels and may block. Keep thread count modest on mobile.

Dense and sparse fields already have sliced work; start with that before adding threads. Numeric patches and dirty journals reduce transfer/copy costs when changes are sparse, not when everything changes. Native snapshot interpolation is positional only; handle teleports and rotations explicitly. Profiling must never drive authoritative deterministic state unless recorded as explicit input.

Acceptance: identical serial and threaded outputs, no stale publication, pause/resume, refused capacity, failure/cancel/shutdown, stable ID matching after removal, frame-time distribution on representative devices. Use check_runtime_pipeline.gd, check_numeric_workers.gd and check_position_snapshots.gd.
