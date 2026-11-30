# Current development checkpoint

- Branch devtools/runtime-planning, PR #3. Main baseline 5b9bf1de3a7d99bd2929fcbe5633eacc4d3266cd (PRs #1 and #2 merged).
- Verified input 35b464c29eca37fbc87aaca76aba3aa838aaa750: both CI workflows passed.
- Priorities: reusable physics, AI, optimization, individual autonomous knowledge; now consolidation and practical adoption.
- This stage: concise README, grouped linked index, decision matrix, integration guide, preserved historical checkpoint.
- Next: executable adoption profiles, native resource ledger and persistence, benchmark runner. Verify head/CI. No consumer changes/builds/releases.
- Evidence: native sparse field 670 active visits vs 10 million dense visits in synthetic workload; 500 exact dynamic portal routes vs Dijkstra; 1,000-agent local exchange verified 20,000 decisions and conservation; threaded pipeline serial parity. Counts, not mobile timing.
- Read [history](development-history.md) only for past decisions. Archive superseded notes rather than expanding this file indefinitely.

- Added seven executable profiles, native/reference/both modes, plan/lock integration and documentation/index checks. Verify full CI. Next native event/resource persistence and benchmark tooling.

- Added four practical subsystem adapter guides, preserving concurrent README/index/profile work. Next: native ledger and restore coverage; verify CI.

- Added native bounded integer resource ledger, atomic transactions, overflow guard and Variant restore. Local-ecology adoption profile now includes native ledger. Verify CI; next event/lease restore.

- Native agenda and lease checkpoint/restore added, preserving overdue events, stable IDs, resource ownership and exact expiry replay. Adoption profile head 87574d848f8f7b5c6b77752f8fd626d800f22a55 passed both CI workflows. Verify final native ledger/restore CI. Next benchmark runner and executable adapter validation.

- Added common benchmark runner and three existing workload adapters, deterministic validation, raw timings and regression-compatible reports. Verify CI. Next actual device benchmarks and consumer integration tests.

- Added standalone profile execution and local ecology adapter; CI stages local-ecology and threaded-simulation in fresh projects. Verify final CI; no consumer changes.

- Added larger native ecology fixture (120 individuals, 720 decisions, finite stock, conservative sparse transport and full midpoint component replay). Verify CI. Standalone profile smoke complements this fixture. No consumer changes.

- Verified ccf86862004b2927edf71b0c0c32d41e494e2267 both workflows passed; native ecology 720 decisions, 142 transfers, 578 conflicts, exact checkpoint replay; standalone ecology/threaded smoke passed. Added field density and moving collision comparison runner with independent oracle and raw repeated timings. Verify latest CI.

- Expanded standalone smoke runner and CI to all seven native profiles; added physical-world/crowd composition fixtures. Verify latest CI; no consumer changes.

- Added native AgentClock data-only checkpoint and callback resolver restore, overdue/FIFO replay and invalid snapshot tests; protected serial exhaustion. Verify latest CI.

- Added CI crossover report (eight cases, five repetitions, raw artifact plus compact log). Correctness required; no timing gates. Verify CI including all seven standalone profiles and clock restoration.

- All seven standalone adoption profiles passed both CI workflows at 3dad506313e7b68ef10185a9a58104a928661a1d. Added native serial/1/2/4-worker crossover fixture, nine cases, exact output parity, raw timing logs/artifact. Verify newest full CI. Timing informational only.

- CI crossover at 865cd7ad7487ecdec1a0ea85013ac9510177f5c9 passed: sparse won at 1 source only, persistent broadphase slower than sweep at all 4 motion settings despite fewer checks. Optimized persistent forward adjacency ordering and unchanged neighbor reuse; tests preserve exact ordered budget prefix. Remeasure latest CI; do not claim speedup across different runners.
