# Compare algorithms before adopting

    node bin/compare-algorithms.mjs all 5 > comparison.json
    node bin/compare-algorithms.mjs fields 10
    node bin/compare-algorithms.mjs collision 10

Field comparison starts with identical seeded source locations, compares complete dense and sparse outputs with a tolerance and checks mass and active counts. Varies initial source count over a fixed 128x128 domain. Sparse counts source visits; dense counts main-loop source checks (additional buffer clear and decay scans are not counted). Timings measure transport only, excluding construction, deposits and snapshots.

Collision comparison varies movement size, checks exact sorted pairs at every tick against full sweep and reports reindex count, spatial update candidate checks and exact cached pair checks separately. Persistent setup is included in the measured run; both modes include per-tick output hashing. Do not add different classes of checks and call that a speedup. The runner performs an unmeasured reference run then repeats, checking deterministic fingerprints and counters. It reports raw samples and timing summaries, but no timing assertion. Timing crossover is device/workload dependent, not a universal threshold or Android/Godot measurement. Use the simplest algorithm that satisfies actual consumer requirements.

Toolkit CI records all eight crossover cases with five measured repetitions and uploads the full JSON as the algorithm-crossover artifact. Compact logs report work counts, parity and medians. Timing is informational only; shared runner load and hardware variation are not controlled.
