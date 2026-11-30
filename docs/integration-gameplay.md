# Gameplay foundations integration

Start with a narrow profile instead of replacing the game's rule engine:

    node bin/adopt.mjs plan . gameplay-foundations both ../SomeGame "$(git rev-parse HEAD)"
    node bin/adoption-smoke.mjs . gameplay-foundations

The native profile includes save_manifest.gd, save_file.gd, action_session.gd and effect_set.gd; portable reference mode includes the matching Node tools, content registry and command regression. The standalone example composes native actions with a serialized effect scope, persists the entire action session via the manifest and slot adapter, and compares identical subsequent actions/RNG after restore.

## Adapter boundaries

1. Define stable content IDs and schema fields using ContentRegistry offline (Node). Validate all records and references before shipping them (`node bin/content-check.mjs SCHEMA.json CONTENT.json` from a trusted DevTools checkout); import validated JSON into the consumer's actual resource model. Do not use the registry as a replacement for Godot Resource ownership.
2. Keep authoritative state and rule logic in one adapter. Use ActionSession for bounded, synchronous commands if full copies fit the game's workload; otherwise use equivalent validation/candidate/receipt boundaries in the existing game. Preview only known legal information; commit revalidates. Never send full world state to an autonomous agent or UI just because the adapter can see it.
3. Compose effect scope state inside the candidate action. Advance effect ticks at the rule-defined boundary, evaluate modifiers in the agreed priority order, emit trigger descriptors and execute only through the consumer command dispatcher. No recursive automatic effects; set an explicit action/trigger budget.
4. Publish only on committed receipts. Presentation, animation, sounds and camera may run later; no random calls or hidden-information reveals from presentation.
5. Capture all related components at one completed boundary. Validate every component and migrate into a fresh world before replacing the live one. Recovery is read-only; preserve incompatible saves. Use native Variant for native int64 state.
6. Use runGameplay with trusted command generator, actual invariants and repeated restore to reproduce failures. Use the engine's own tests for native rules and input; no automatic rule interpretation.

Choose real consumer rules, durations, legal commands, visibility and stack policies. No combat stats, equipment types, progression rates, action economy, monetization or world size are built into the toolkit. No multiplayer, localization or accessibility-specific modules in current scope.
