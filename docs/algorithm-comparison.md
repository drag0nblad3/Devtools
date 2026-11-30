# Compare algorithms before adopting

    node bin/compare-algorithms.mjs all 5 > comparison.json
    node bin/compare-algorithms.mjs fields 10
    node bin/compare-algorithms.mjs collision 10

Field comparison starts with identical seeded source locations, compares complete dense and sparse outputs with a tolerance and checks mass and active counts. Varies initial source count over a fixed 128x128 domain. Sparse counts source visits; dense counts main-loop source checks (additional buffer clear and decay scans are not counted). Timings measure transport only, excluding construction, deposits and snapshots.

Collision comparison varies movement size, checks exact sorted pairs at every tick against full sweep and reports reindex count, spatial update candidate checks and exact cached pair checks separately. Persistent setup is included in the measured run; both modes include per-tick output hashing. Do not add different classes of checks and call that a speedup. The runner performs an unmeasured reference run then repeats, checking deterministic fingerprints and counters. It reports raw samples and timing summaries, but no timing assertion. Timing crossover is device/workload dependent, not a universal threshold or Android/Godot measurement. Use the simplest algorithm that satisfies actual consumer requirements.

Toolkit CI records all eight crossover cases with five measured repetitions and uploads the full JSON as the algorithm-crossover artifact. Compact logs report work counts, parity and medians. Timing is informational only; shared runner load and hardware variation are not controlled.

Initial CI observation (revision 865cd7ad7487ecdec1a0ea85013ac9510177f5c9): at 128x128, one-source sparse was faster (0.17 vs 0.50 ms); 16/256/4096 sources favored dense (0.55/1.13/1.40 ms vs sparse 3.99/23.42/39.61 ms). Full sweep was faster for all four 300-object motion cases (4.62–5.99 ms vs persistent 6.99–11.70 ms) even with fewer persistent exact checks. This prompted caching forward adjacency order. These are one shared-runner sample, not a stable threshold or native performance claim.

Larger collision workload: `node bin/compare-algorithms.mjs collision-scale 3`. 1,500 and 5,000 objects, 20 ticks, approximately one move per 15 objects per tick, with a cube side scaled to preserve approximate density (integer rounding). Small/large motion cases; setup and result hashing still included, three repetitions in CI. Counts and domain are recorded explicitly. No guarantee for dense piles or different shape distributions.


## Controlled-density scaling (verified CI)

Revision 00d40a0b6bd8b5df27f7267a8acbe54b8056f0eb, three measured repetitions per case; median ms, before the later in-place sweep compaction:

| Objects | Cube side | Motion | Full sweep | Persistent |
|---:|---:|---:|---:|---:|
| 1500 | 69 | 0.05 | 34.80 | 30.43 |
| 1500 | 69 | 2 | 37.21 | 46.48 |
| 5000 | 103 | 0.05 | 209.38 | 96.21 |
| 5000 | 103 | 2 | 258.14 | 210.58 |

All pair sets matched at every tick. At 5,000 objects and small movement, the sweep made 11,360,824 candidate checks over 20 ticks; the persistent index made 154,620 exact candidate checks plus 17,990 update checks. The latter includes initial insertions but excludes other indexing work. Persistent setup and pair hashing are in the measured elapsed time. The observed crossover depends on motion, density, bounds, query frequency and implementation overhead. A later sweep optimization may shift it; repeat matched benchmarks on the consumer workload before adopting.
