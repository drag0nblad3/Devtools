# Current development checkpoint

- Branch devtools/runtime-planning, PR #3; main baseline 5b9bf1de3a7d99bd2929fcbe5633eacc4d3266cd. Priorities: measured performance, physics, independent AI, practical adoption.
- Verified 529bb5ce439eefea3d11c5ab38549ac2025df2ef both workflows passed including all seven standalone profiles, 5,000 worker cancellation/revision attempts accepted and peak outstanding wake 1, subsequent valid result; native field crossover all 8 cases exactly equal and conservative. Earlier ccf86862004b2927edf71b0c0c32d41e494e2267 native ecology passed 720 decisions/142 transfers/578 conflicts and midpoint replay.
- Controlled-density collision 5,000-object small motion: 209.38 ms sweep vs 96.21 ms persistent; large motion 258.14 vs 210.58 ms. See algorithm-comparison.md. Native field baseline 512x512 single source 1248.85 ms dense vs 4.16 ms sparse; 4096 sources 1265.92 vs 7188.15 ms. See native-field-benchmark.md. Shared CI, not Android or real-game timing.
- Latest changes: sweep in-place active compaction, optional explicit/auto axis (999 vs 499500 checks narrow-line oracle; toolkit passed at edf086a564becb7187e9076856a20adc9d23f9a3); dense precomputed six-direction masks and retained weights; sparse precomputed enabled directions, cached decay and reduced dictionary lookups. Latest code head f74faf5441cf9f37fd8f7edf39532b30751bc365; verify final full CI and remeasure fields. No measured optimized-field speedup yet.
- Next: validate updated native field parity/timings and quantify same-run crossover; profile real approved consumer workloads; consider packed active-cell representation or adaptive field storage only if evidence supports complexity. Continue integration/optimization before expanding the tool surface. No consumer changes, builds, releases or merge.
- Detailed history: development-history.md.

- Verified deeee2feb622b5e71e3c8f0c372f3dac32ca4eca both workflows passed; optimized native fields all eight exact. Added packed active-cell field with budgeted deferred clearing, atomic publication, directional walls/decay/cancel/checkpoint parity. Verify CI, then extend crossover benchmark to compare all three backends.

- Extended native field crossover to three backends, rotating order, exact repeat parity, explicit cleanup work, shared-run measurements. Verify latest CI before interpreting crossover.

- Added native atomic batch submission (2M total numeric values), snapshot staging outside queue lock, all-or-none revision/capacity validation, empty/full drain fast paths, tests and integration into native 1000-entity pipeline. Verify latest CI.

- Added native dense field data-only checkpoint/restore, revision tracking and exact continuation/invalid wall restore tests. Dense, packed active and dictionary sparse now all support completed-state persistence; formats are backend-specific. Verify latest CI.

- Added native single-vs-batch dispatch benchmark, 128 small jobs, one/four workers, five repetitions, exact result parity and separate dispatch/barrier timings. Verify latest full CI; no speed claim until measured.

- Fixed native workflow YAML: packed field commands were inadvertently inserted under an artifact upload mapping, preventing Godot workflow from starting on recent commits. Moved to explicit run step. Toolkit passed through 8a2d9db00180ce85a9e58e5c784629b8e3fdcc92; full native verification now required at corrected head.
