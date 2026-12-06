# Choose the right tool

Prefer one authoritative implementation per responsibility. Portable JS modules are useful test oracles/offline tools; native counterparts are runtime alternatives, not additional systems to run simultaneously.

| Problem | Prefer | Upgrade when |
|---|---|---|
| Flat weighted route | grid_route.gd / pathfinding.mjs | Layered explicit links need graph_route.gd |
| Many routes on one graph | graph_snapshot.gd + graph_route.gd | Common destinations justify goal_field.gd; JS portal caches suit regional repeated routes |
| Background routing | route_worker.gd | General pure numerical work uses numeric_worker_pool.gd |
| Local point neighbors | spatial_points.gd | Extents need spatial-3d.mjs; slowly moving candidate pairs use persistent-broadphase.mjs |
| Actual collision legality | Godot physics queries/traversal probe | Proxy contacts/impulses are separate approximations |
| Predictable behavior | behavior_tree.gd or behavior-machine.mjs | Fact planning for multi-step goals; beam search for forward models |
| Independent agents | local_agent.gd + agent_clock.gd | Individual learning/needs add feedback, not a second command system |
| Explicit team assignment | group_assignment.gd | Only where a central coordinator is modeled |
| Local competition | resource_leases.gd | Quantity exchange uses separate ledger; possession is not implied |
| Environmental transport | scalar_field.gd for dense symmetric transport | active_field.gd for finite sparse activity; sparse_field.gd for huge sparse worlds; measure crossover |
| Dirty IDs | change-journal.mjs | state-delta.mjs for transaction history; numeric-patches.mjs for numeric snapshots |
| Runtime state | entity_table.gd | position_snapshots.gd for presentation; not a full ECS |
| Optional refresh throttling | simulation_detail.gd | agent_clock.gd for due-time scheduling; never skip mandatory rules |
| Timing | hotspot_probe.gd for flat scopes | span_profiler.gd for exclusive nested costs; event trace for causality |
| Offline experiments | simulation.mjs, policy-compare.mjs | parallel-simulation.mjs for independent seeds; parameter-tuning.mjs for holdout |
| Dependency delivery | bundle planner + tool-lock | pack stages reviewed files in a new directory |

## Common contracts

- Authority: one world adapter executes actual actions and resource changes; policies see only permitted observations.
- Budget/pending/expiry_pending is not success, failure, unreachable or clearance. Resume work or explicitly degrade optional work.
- Use monotonic simulation ticks/seconds; wall clock is for instrumentation and presentation scheduling.
- Stable IDs are not packed row indices. Reject stale results and revalidate actual legality.
- Worker inputs detached or immutable by contract. No concurrent scene mutation.
- Versioned component checkpoints are not full saves. Align receipts and authoritative state at a boundary; Variant preserves int64 RNG unlike generic JSON.
- Independent seeded streams; JS and Godot streams are not assumed identical.
- Compare matched workloads and include allocation/queue overhead. Measure target-device p95/p99 before claiming speedups.

Use [algorithm crossover comparisons](algorithm-comparison.md) before selecting dense/sparse fields or persistent/full-sweep collision candidates. Never assume a sparse representation is faster for a dense workload.

For native Godot diffusion choose using [native field crossover](native-field-benchmark.md); JS crossover is not a substitute.


## Measured starting points (not universal defaults)

- For portable collision candidates, begin with sweep-and-prune; opt into the best known sweep axis for long narrow maps, or test the automatic heuristic. Persistent fat bounds become attractive with thousands of objects and small motion. In one shared-runner 5,000-object benchmark they took 96 ms vs 209 ms for the older sweep; the 300-object case usually favored the sweep. Measure your actual geometry, update fraction and query cadence.
- For native fields, choose dense when activity covers much of a bounded region. On the pre-optimization native 512x512 fixture, a single source took 4.2 ms sparse vs 1249 ms dense over 12 steps; 4096 sources took 7188 ms sparse vs 1266 ms dense. JS crossover differs substantially. Do not equate source count with steady-state active fraction, or extrapolate to mobile.
- For background work, distinguish throughput, barrier latency and rendering responsiveness. One worker may preserve main-thread responsiveness without reducing total latency. Pure numerical batches benefited from multiple workers in the native benchmark; scene operations remain main-thread only.
- Keep the simpler backend available for rollback and compare exact oracle results before switching. No automatic runtime backend choice is made by DevTools.

For finite mostly empty or moderately active grids, compare the [packed active-cell field](active-field.md) against dense and dictionary sparse backends. It allocates fixed grid storage, processes active sources, and budgets old-buffer cleanup; it is not a replacement for enormous sparse domains.

The verified [three-way field benchmark](native-field-benchmark.md) shows packed active wins low-to-moderate density in the tested finite domains, while dense wins high occupancy. Use explicit [checkpoint conversion](field-checkpoint.md) only at a completed boundary. Worker batch submission reduces caller overhead but not necessarily total barrier latency.

## Final assurance tool selection
- Use gameplay-regression for one action-session scenario and gameplay-campaign for a policy/seed campaign; failure-reduction consumes an exact failure signature. Finite rule audit and campaign solvability remain bounded explicit-state analyses; a stochastic run limit alone is not proof of a softlock.
- Use strategy-tournament/playtest-matchups for observed paired competition, adversarial-policy-audit for worst observed challenge, parameter-tuning for deterministic game metrics and hardware-calibration for measured settings with semantic parity and independent holdout.
- Use EventAgenda/ActorAgenda for sparse individual events, WorkBudget/DependencyJobs for resumable work, MultirateSystems for a small graph of periodic systems with committed snapshots. These solve different scheduling contracts; do not schedule the same authority in two loops.
- Use development-index for lexical source/impact review, system-ownership-audit for explicit declarations, and adoption-advisor for capability recommendations. Existing bundle/lock/pack tools are authoritative for staging.
- Use state-delta for revisioned state changes, checkpoint for authoritative restoration, replay-diff for divergence diagnosis and failure-reduction for smaller reproductions. Keep diagnostic replay isolated from player-visible undo.

For diagnostic time travel use action-timeline rather than adding player undo or copying all state every command. Its sparse checkpoints and deterministic replay compose ActionSession; recording/branching are private developer operations and do not alter live consumer state.
