# Development checkpoint

Scope: game-agnostic Godot 4.5 + Node tools in Devtools; PR #1, branch devtools/godot-foundation. Verify current branch and CI before continuing; no consumer changes or build/merge unless requested.

Verified boundary before latest simulation/ambient changes: 1fe3fb3ef1a2beeab9348a055b1380db81a270ac passed both CI suites. Grid and graph background worker, native directed A*, exact JS portal router, performance gates and visual gait planner included. Portal fixture: 120 queries, 3072 nodes, 183800 direct expansions vs 10560 total portal/local expansions, equal route cost. Earlier route cache: 90470 -> 9047 expansions; 180/200 hits. These are synthetic operation counts, not device frame times.

Subsequent additions: deterministic simulation and replay, compact tool index, periodic ambience and loop adapter. Check their CI results, fix failures before adding new work. Avoid re-reading all docs: use tool-index.md and targeted files.

Next candidates: shared immutable native graph snapshots and native portal caches, worker coalescing/cancellation per request, collision-aware navigation adapters without game rules, terrain-aware foot target generation and joint constraints, reusable ribbons/weather shaders, simulation parallel batches and paired comparisons. Existing GDScript search copies data per job; measure initialization cost before optimizing. Keep all generated assets original. Do not relax correctness or budget checks just to make tests pass.
