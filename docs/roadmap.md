# Broader reusable game-development roadmap

Planning review after the simulation/performance foundation. This is a proposal, not completed functionality or an audit of current consumer repositories. The existing tool index already covers navigation, local autonomous agents, physical approximations, environmental transport, scheduling, resource accounting, procedural meshes/terrain/architecture, sound generation, animation/IK, visual effects, safe layout, reproducibility, and adoption. Avoid rebuilding those or wrapping Godot built-ins merely for uniformity.

## Priority A: foundations almost every game needs

| Tool family | Useful first deliverable | Acceptance evidence |
|---|---|---|
| Save lifecycle | versioned world manifest, component IDs, ordered migrations, atomic temporary-file replacement and verified backup recovery; exact integer preservation and object-disabled decode | old saves migrate, corrupted/truncated saves recover, failed save leaves prior valid copy; no hidden game-state changes |
| Gameplay transactions and effect rules | validate/preview/commit commands, explicit RNG receipts, ordered modifiers, durations, stacking policies, triggers and reversible actions when no hidden information was revealed | same action preview and execution legality; stable ordering; no duplicated trigger execution; undo cannot rewind revealed randomness/information |
| Content registry and validation | stable content IDs, typed JSON/Resource schemas, reference graph, duplicate/missing references, migration aliases and concise validation reports | malformed records fail before runtime; rename/migration preserves IDs; no game-specific rules hardcoded |
| Input and selection | gesture arbitration (tap/drag/pinch/long press), modal ownership, Android back, safe-area layout integration, keyboard/gamepad focus and rebindable actions | replay synthetic input sequences; no tap-through; cancellation on interruption; portrait and landscape tests |
| Camera and presentation | orbit/pan/zoom/focus, bounds, occlusion handling, smooth transitions, action playback queue, skip/speed controls and presentation-only effects | fixed simulation outcome independent of camera/animation speed; interrupted transition safe; touch and controller support |
| Game-level regression harness | deterministic scripted input/actions, screenshots, save-load roundtrip, rule invariants, headless random scenario generation and compact failure traces | failing seeds reproduced exactly; no swallowed script errors; visual tolerance documented; device results distinct from headless |

## Priority B: high-value gameplay and production tools

- Inventory, equipment and crafting: generic slot/tag constraints, stack limits, recipes and atomic multi-resource transformations, building on the resource ledger rather than making a second economy.
- Progression and loot: weighted sampling, rarity pools, reward budgets, prerequisites, unlock graphs, branching objectives and balance reports; explicit seeds and constraints, no automatic monetization or difficulty manipulation.
- Procedural level/encounter generation: constraint-based room/graph layouts, connectivity/reachability, spawn spacing, solvability checks, seed-based scenario editing and content budgets. Compose existing geometry/terrain and navigation instead of replacing them.
- Runtime asset lifecycle: priority prefetch, cancellation, bounded cache, loading screen/progress, warmup and fallback, with main-thread resource creation where required. Use native Godot loader features; do not duplicate its resource cache blindly.
- Audio/presentation orchestration: voice limiting/priorities, spatial audio, music transitions, ducking, visual event routing, damage-number batching, haptic patterns. Compose existing audio/effect generators and pools.
- Contextual tutorials: declarative objectives, observable event predicates, completion receipts, dismiss/replay and optional guidance; no hardcoded mechanics or automatic game-rule changes.
- Debugging and designer inspection: generic in-game inspector for selected entities, permitted agent knowledge, goals/receipts, profiler timelines, field overlays, path visualization, seed controls and reproducible scenario export. Debug only, privileged information never fed to policies or enabled in release by default.

## Priority C: only with a demonstrated consumer need

- Full quest/narrative editors, dialogue tooling, mod loading/sandboxing, cloud synchronization or platform service integration. Start with data validation and local assets; don't prematurely build a full platform.
- Specialized fluid/rigid-body solvers, advanced graphics pipelines, full ECS or editor replacement: use engine systems until real workload evidence shows the need.
- Release automation and build/signing checks: explicit approval, no secrets in repo or logs, never auto-release.

## No current plans to implement

Multiplayer (including replication, rollback and reconnect), localization, and accessibility-specific systems are explicitly outside the current roadmap. Do not add these unless the user changes scope. Ordinary responsive touch controls, safe layout, and robust modal handling remain in scope.

## Suggested next sequence

1. Harden game-level save/load, migrations and regression harness as complementary foundations.
2. Add content validation and gameplay transaction/effect primitives, keeping rule authority in the consumer.
3. Add portable mobile input/modal ownership and camera/action presentation controls with a small standalone scene fixture.
4. Then inventory/progression/procedural scenario tooling and asset lifecycle.
5. Adopt a narrow module in an explicitly approved real consumer, run its own tests, compare baseline and candidate, and record the lessons. Do not treat synthetic benchmarks as device evidence.

Recommended scope: small independent modules with stable IDs, bounded work, documented units, explicit error receipts, no mandatory autoload, and verified clean staged adoption. No automatic installation, game-specific policy or duplicated engine authority. Prioritize by frequency of use, existing coverage, implementation risk and measured integration benefit. Keep existing simulation toolkit consolidated and maintained rather than endlessly growing the algorithm catalog.

## Implementation progress

The first gameplay foundation stage now includes native and portable save lifecycle, action transactions and effects; portable content registry/CLI and deterministic command regression; standalone gameplay-foundations profile and adapter guide. Latest standalone smoke and Toolkit passed at 1f9cde81c81ab7b98e56d1f88a2959f4b810ce65; full native validation pending at time of writing. These are reusable primitives, not a complete gameplay engine or a replacement for consumer rules. Next priority is mobile input/modal ownership and camera/action presentation, then broader scene-level testing. Remaining items above are planned, not implemented by this stage.

Player-presentation stage: added native/portable input ownership and gesture tracking, native event routing/orbit camera, portable/native presentation queue, ninth standalone adoption profile, manifest-driven headless scene regression and camera clearance helper reusing existing sphere casts. Full CI passed initial profile at dd218a316191233f39a2f7efe2b8ff196216d3f5. Final obstruction checks pending. Next inventory/equipment/crafting, progression/rewards and procedural scenarios. Native device touch, real GUI integration and visual review remain consumer responsibilities.

Content and runtime services stage: native/portable recipes, equipment, prerequisites, reward selection, contextual objectives and seeded scenario topology; native asset request coordinator, audio voice admission and debug inspector. Individual tests and full CI verified at 7f65ff4257c4059417ea8bf9683fa8dbf524f1d2. Added content-progression and runtime-services adoption profiles and multi-component action rollback fixture; latest native standalone checks pending. Remaining work includes scenario realization/game-rule solvability, actual designer visualization, audio transition/ducking orchestration, asset handoff/fallback and device/consumer validation. Existing primitives are not complete game systems. Exclusions unchanged.

## Expanded procedural generation workstream

User explicitly requested substantially deeper general procedural content generation. See [procedural generation selection matrix and integration workflow](procedural-generation.md). Individual modules through 079fffaa6522215e34b38dadee97adf158b0cf9c passed both workflows. Includes exact constraints and numeric allocations, hierarchical and parametric content, example-based/local tile synthesis, organic and room layouts, region fields, object placement, occupancy geometry, state reachability, quality-diversity curation, and versioned multi-stage pipelines. Native topology/geometry plus portable libraries have a twelfth adoption profile; final cross-language integration and corrected bundle CI pending. Future work: larger incremental constraint propagation, multilevel spaces, modular procedural geometry/materials, ecological and semantic content graphs, designer exploration and reproducible incremental generation. Continue other approved roadmap areas; exclusions unchanged.

Overall continuation: added opt-in incremental constraint propagation with measured counted-work reduction on a local-chain fixture, generation-safe native asset group handoff, audio transitions and ducking, stacked layout reservations, native inclined connectors, selective generation caching, typed 3D modular attachments and native pivot realization, and debug-only batched geometry overlay. Both workflows passed through debc4722da9bfb9b05332f25bb710401930dd35f. The overlay API inspection error was fixed; latest standalone/portable-to-native tests remain to be checked. Remaining deeper priorities are semantic/ecological generation, physical layer openings/landings/headroom, material and visual authoring, complete designer tooling, and measured consumer integration. Exclusions unchanged.

Semantic/ecology and physical-authoring continuation: constrained relationship networks, feasible objective dependency networks, habitat allocation, exact capacity matching, native stair construction and sampled headroom, explicit floor openings/landing audits, coordinated material families, static offline comparison galleries, composed semantic ecology fixture and integer weighted index. Full CI passed through 503db3f362abdf880faf1f270b5ddbefd01810b8; all 470 Toolkit tests passed at f46aae8c6f010abbf0e803092696d19768faffd1. Final combined generated opening/stair integration native validation pending at recording. Habitat fixture 165997 -> 14000 charged operations on 400 sites and 600 units with exact allocation parity (not elapsed time). Next deeper ecology/agent dynamics, scalable regional generation, rule-aware missions, connected physical layouts and designer review workflows. No excluded areas or consumer changes.
