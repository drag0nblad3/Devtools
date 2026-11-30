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
| Dense diffusion | scalar_field.gd | sparse_field.gd when most cells empty; benchmark crossover |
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
