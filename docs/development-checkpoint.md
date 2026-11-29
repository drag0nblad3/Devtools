# Development checkpoint

Scope: game-agnostic Godot 4.5 + Node tooling in Devtools. PR #1 is intended for merge on user's instruction after full CI. Verify current branch/PR and CI status before continuing. No consumer changes or builds.

Verified through 3796f8bb1ba760ac1c000ba9ed40a26eee1154b7: both CI suites passed. Includes background routing, layered graph and exact JS portal caches, visual gait, deterministic simulations, periodic ambience (PCM fixture corrected), analytic physics, explainable utility and bounded fact/beam planning. Later additions: native Godot physics queries and utility selection, rigid-body fixture, paired policy comparison. Verify final CI before integration.

Known benchmarks: portal routing 183800 -> 10560 expansions (120 queries); repeated route cache 90470 -> 9047 expansions (200 queries); exact route cost preserved. 256 synthetic simulation replays matched. These are synthetic fixtures, not Android performance results. See docs/tool-index.md to select relevant docs only.

Next: shared native graph snapshots/portal caches, background per-request cancellation, spatial broadphase adapters, stable locomotion on irregular surfaces, native fact/beam adapters, opponent and uncertainty models, parallel playtest batches, reusable shaders and effects. Use engine physics for complex dynamics; the portable reference is analytic and limited. Keep decisions imperfect when desired while preserving legality and explainability. Measure before optimizing and keep consumer gameplay rules in consumer repos.
