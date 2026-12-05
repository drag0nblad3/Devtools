# Advanced game systems — stage 3

Previous checkpoint d572d959cb3b3aac29a1a96d767e2cf130cfeb53 passed Toolkit and Geometry/Godot CI. Nine new independent or adapter-driven reference modules:

| Area | Module | Contract |
|---|---|---|
| Rules | owned-rule-intents.mjs | Explicit active owned sources, deterministic source ordering, caller-authorized context, provenance on every intent, all-or-none evaluation output. |
| Simulation | weighted-population-allocation.mjs | Exact integer proportional allocation with fixed individual quantities and deterministic largest remainders. |
| Narrative | observed-objective-lifecycle.mjs | Revisioned observed event progress, authorization, duplicate receipts, completion and expiry. |
| Characters | wearable-layer-plan.mjs | Prioritized multi-region clothing coverage with per-region layer exclusivity and thickness limits. |
| Animation | continuous-contact-plan.mjs | Exact minimum-cost path over explicit feasible contact poses, support count, unique anchors and per-transition contact-change limits. |
| UI | inventory-placement-commit.mjs | Authoritative dimensions and rotation permission, revision and authorization checks, consumer occupancy validator and atomic replacement. |
| Visual style | material-palette-recipes.mjs | Ordered linear-RGB color recipes and explicit PBR scalar factors. |
| Rendering | impostor-view-selection.mjs | Angular view selection over supplied baked view directions with hysteresis. |
| Audio | chord-voice-leading.mjs | Bounded exact dynamic programming over ordered chord voicings, pitch-class coverage and semitone movement. |

## Scope and adoption

Rule binding is not a competing evaluator. Pass compileEventRuleProgram evaluation and an authorized context builder; apply intentions using the existing ActionSession/EffectSet or consumer rules. Source instances must be unique; active and owner flags come from authoritative state, not the client. No grants, nested events, replay deduplication or target policy inferred. Source callbacks must be pure and trusted. Ordering is by source priority/ID, then evaluator order.

Population allocation uses BigInt internally, returning safe integers. No hidden RNG or claim that weights are statistically calibrated. Fixed values and ID roster are explicit; remaining mass is allocated independently for each key, not correlated or constrained by carrying capacity. No automatic identity creation/death or aggregate timestep. Empty eligibility with residual yields failure, no partial members.

Objective lifecycle consumes already-authorized observed events; caller owns canonical event IDs, provenance, meaningful amount and cancellation. Deadline is inclusive; once expired on processing time, late events do not complete it. No auto grant, reward, world mutation or prose. Receipt cap requires archival policy outside this helper. Clothing thickness units and coverage regions are consumer-defined; no mesh intersection or skinning. Priority greedily selects parts; no optimal set guarantee.

Contact continuity searches caller-enumerated feasible poses, not all geometry. Limits count any changed anchor including release; per-frame support is not proof of physical stability, velocity or collision safety. The exact result is conditional on enumerated pose candidates and completed budget; use IK/physics in consumer. Inventory commit uses trusted preview and authorization callbacks; caller publishes atomically against current state revision, not network-supplied metadata. Shape remains authoritative; no cross-container custody, stacking or equipment policy. Copies are shallow for unrelated item metadata; nested metadata must be treated as immutable.

Material palette uses linear RGB [0,1], not sRGB mixing; PBR factors are caller-authored. No texture bake or mesh generation. Impostor selects existing views, not actual baking/blending or performance measurement. Chord voicing uses original supplied pitch classes and voice ranges; no audio playback or imitation. Voices cannot cross, each chord pitch class must appear, and cost is summed absolute pitch change. It does not evaluate musical aesthetics, parallel intervals or rhythmic structure.

## Verification

Run node --test tests/advanced-game-systems-stage3.test.mjs. Direct synchronous checks of all nine modules passed, including 100 exact allocations, a maximum safe-integer allocation, continuity lookahead, authorization and replay rejection. Node fixture also composes actual event compiler with ActionSession, actual inventory placement validation, existing aggregation, and harmonic progression with voicing. Full CI for this new commit is pending at recording.

## Next stage

Prioritize wider integration and hardening: native adapters only where useful, rule provenance and event receipts across effects, aggregate transitions with stored identities and long-run conservation, observed objective feasibility, actual clothing geometry, pose candidate generation and terrain checks, inventory layout rendering, style-driven asset manifests, impostor bake/import fixtures, original audio realization. Keep workshop PR #10 separate; no consumer modifications or builds.
