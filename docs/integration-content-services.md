# Content-driven gameplay and runtime services

Select only the capabilities a game needs:

    node bin/adopt.mjs plan . content-progression both ../SomeGame "$(git rev-parse HEAD)"
    node bin/adopt.mjs plan . runtime-services native ../SomeGame "$(git rev-parse HEAD)"
    node bin/adoption-smoke.mjs . content-progression
    node bin/adoption-smoke.mjs . runtime-services

## Game rule boundary

Use the content registry and stable IDs to validate consumer recipe, item, reward and progression definitions before runtime. Stack quantities belong to ResourceLedger, not equipment slots. Recipes preview gross inputs and final capacities and commit integer changes atomically. EquipmentSlots is a single loadout map, not proof of item possession. Prerequisite graphs and reward selection provide receipts and costs, not actual payments, unlock grants, XP curves or item creation. For multi-system commands, restore candidate copies from the current authoritative ActionSession state, validate all costs and ownership, perform each operation on candidates, check cross-component invariants, and publish only after the entire transaction succeeds. Never mutate a live ledger and then discover a later unlock is invalid. Pass private action RNG to reward selection; avoid global RNG and automatic retries.

Contextual objectives consume ordered committed observations, not guesses from input or presentation. Persist the objective checkpoint and event sequence at the same save boundary. Optional guidance must not enforce game rules. ScenarioTopology produces connected abstract rooms and optional links with explicit shortfall. Realize geometry using existing geometry/terrain tools, then check actual traversal, encounter constraints and game-specific solvability; graph connectivity alone is insufficient.

## Runtime and presentation boundary

AssetRequests coordinates the engine threaded resource loader. Request canonical paths, track the current scene generation outside the coordinator, poll within a budget, and suppress obsolete results. Do not instantiate scene nodes on worker threads. Retained entry count is not actual memory residency; measure on target devices. Voice admission returns explicit start/steal/expire decisions; use existing engine players and buses for actual sound. DebugInspector starts disabled and cannot enable in non-debug builds. Register only explicit read-only providers; keep permitted observations and designer-only state separate. Use existing trace/profiling/field/path tools to build actual inspection UI.

## Validation

Each profile stages only its dependencies and executes multiple native contract fixtures. It is not a consumer audit, complete inventory system, scenario generator with game rules, audio mixer, designer UI, or device performance benchmark. Keep consumer-specific mechanics and rendering in the consumer. Multiplayer, localization and accessibility-specific tooling remain excluded.

The content profile includes an executable native multi-component transaction fixture: craft, pay, unlock, equip and select a reward on detached candidate state; deliberately abort after random selection and verify that no candidate or RNG state is published, then compare a valid action with an untouched session. This synthetic composition demonstrates an atomic boundary, not a consumer game rule system.

Runtime service extensions: [asset group handoff](asset-handoff.md) keeps required assets atomic at a generation boundary and suppresses stale results, [audio mix](audio-mix.md) provides presentation gains and independent duck tokens, and [debug overlay](debug-overlay.md) renders explicit bounded permitted snapshots in debug builds. These are adapters, not automatic scene transitions, audio playback or a full designer UI. Device and visual review remain separate.
