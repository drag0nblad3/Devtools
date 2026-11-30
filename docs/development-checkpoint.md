# Current development checkpoint

- Branch devtools/runtime-planning, PR #3. Main baseline 5b9bf1de3a7d99bd2929fcbe5633eacc4d3266cd. User prioritizes practical adoption, physics, independent AI and measured performance.
- Verified head 5546ecb8073b1489a580dad0445cc194602008d7: both workflows passed, all seven standalone profiles, native ecology and scheduler checkpoint replay, nine worker crossover cases, eight algorithm crossover cases.
- Native ecology: 720 decisions, 142 transfers, 578 conflicts, exact midpoint replay. Worker benchmark 131072 values: 59.849 ms serial, 30.584 ms four workers, 66.135 ms one worker on shared CI. Not Android or real-game timings.
- Dense/sparse field benchmark found identical results; sparse wins one-source case only on 128x128, dense faster with 16+ sources. Sweep faster than persistent broadphase at 300 objects before ordering-cache optimization. See algorithm-comparison.md and native-worker-benchmark.md.
- Latest change 9541f76bab5b7d8be7fb2b17e522f802d5b42947 caches persistent forward adjacency ordering and avoids edge detach/re-add for unchanged neighborhoods. New ordered-prefix tests; full CI and updated crossover report pending at checkpoint creation.
- Next: verify latest CI; evaluate optimized broadphase on larger workloads, native dense/sparse crossover, reduce unnecessary scheduler/worker overhead based on measured evidence, improve consumer adoption with actual approved consumer tests. Don't claim device timings from CI. No consumer modifications, builds or releases; PR open.
- Detailed history: development-history.md. Keep this checkpoint concise.

- Verified 2e932d9417d7bb2bb54d836ca52c3f495b65b2fe both workflows passed. Optimized small-case collision crossover is mixed (persistent 5.94 vs sweep 6.95 ms at .25 movement, slower in other three; shared CI variability). Added 1500/5000-object controlled-density comparisons and CI artifact. Verify latest CI.

- Added native dense/sparse field crossover: eight workload cases, three repeats, per-cell oracle, mass and work counters, CI artifacts. Verify latest engine run.

- Numeric worker pool coalesces outstanding semaphore notifications by available workers, preventing cancellation/revision storms from accumulating unbounded wake debt; native 5000-iteration stress fixture, final valid job and peak wake count. Verify full CI and worker benchmark parity.

- Scale crossover toolkit passed: 5000 objects small motion 209.38 ms sweep vs 96.21 ms persistent (11.36M vs 154620 pair checks plus 17990 update checks); large motion 258.14 vs 210.58 ms. Added optional auto/explicit sweep axis and in-place compaction, exact parity/default ordered-prefix regression. Verify latest CI.

- Native baseline field crossover all eight cases passed, exact output parity; 512x512 single-source dense 1248.85ms vs sparse 4.16ms, 4096-source dense 1265.92ms vs sparse 7188.15ms. Both native worker storm workflows passed at 529bb5ce439eefea3d11c5ab38549ac2025df2ef. Optimized dense six-bit connectivity and per-mask retained weights, added exact coordinate oracle. Verify CI and updated native timings.

- Optimized sparse native transport (enabled direction list, cached decay, no wall lookup in wall-free field, capacity lookup only at cap) with directional/decay/wall regression. Verify full CI and updated field benchmark; no device timing claim.
