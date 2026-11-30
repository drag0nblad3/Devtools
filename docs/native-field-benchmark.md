# Native field crossover

    godot --headless --path godot-lab -s check_field_benchmark.gd

Compare native dense, dictionary sparse, and packed active fields on 128x128 and 512x512 grids, each with 1, 16, 256 and 4096 seeded unit deposits, 12 steps, identical symmetric coefficients and no decay or walls. One warmup and three measured repeats; rotate execution order. Timing covers begin/advance and final atomic publication, excludes configuration, deposit, and oracle scans. Report raw microsecond samples, median, active cells and visits. Every repeat must reproduce its own field exactly; all backends' outputs agree within 1e-9 and both conserve mass within 1e-6. The JS comparison is a separate implementation, not a prediction of Godot timing.

Run on representative hardware before selecting a field backend. Dense configuration and memory costs are omitted here, sparse directional fractions and dynamic walls are not compared. Packed active additionally reports deferred cleanup work separately from source visits. No automatic switch, pruning, or timing threshold. CI logs and retains measurements; shared runners do not establish mobile latency.

## Baseline native CI results

Godot 4.5.1 shared Linux runner, revision 6aebcbef0ea07026c1d8b13b83ef300929521692. Median elapsed ms for 12 steps:

| Grid | Sources | Dense | Sparse |
|---|---:|---:|---:|
| 128x128 | 1 | 78.661 | 4.044 |
| 128x128 | 16 | 78.999 | 61.389 |
| 128x128 | 256 | 77.006 | 405.459 |
| 128x128 | 4096 | 78.595 | 648.066 |
| 512x512 | 1 | 1248.849 | 4.155 |
| 512x512 | 16 | 1289.495 | 64.585 |
| 512x512 | 256 | 1243.127 | 1003.823 |
| 512x512 | 4096 | 1265.920 | 7188.150 |

All eight cases had zero maximum per-cell difference and conserved mass. This confirms workload-dependent crossover and that JS timings are not transferable. The dense implementation was subsequently optimized with full connectivity masks and cached retained coefficients; these values are the pre-optimization baseline, not the new timings. Shared-runner comparisons are indicative only.

The packed-active backend is finite and preallocates roughly 25 bytes per cell plus active lists; see [active field](active-field.md). The three-way same-run comparison supersedes cross-run timing extrapolation. Earlier two-way baselines remain useful historical evidence.


## Optimized two-way reference (before packed active)

Verified revision deeee2feb622b5e71e3c8f0c372f3dac32ca4eca, both workflows passed. Shared CI median milliseconds, twelve transport steps:

| Grid | Sources | Dense | Sparse |
|---|---:|---:|---:|
| 128x128 | 1 | 65.678 | 3.868 |
| 128x128 | 16 | 70.704 | 58.249 |
| 128x128 | 256 | 72.475 | 389.978 |
| 128x128 | 4096 | 68.223 | 618.478 |
| 512x512 | 1 | 1098.992 | 3.929 |
| 512x512 | 16 | 1116.453 | 60.719 |
| 512x512 | 256 | 1090.765 | 942.721 |
| 512x512 | 4096 | 1110.896 | 6809.252 |

All eight cases zero maximum error and conserved mass. The different shared-runner measurements are indicative, not a controlled before/after speedup. Use the current same-run three-backend benchmark to assess actual selection.
