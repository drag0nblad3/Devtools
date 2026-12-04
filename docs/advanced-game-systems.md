# Advanced game systems — stage 1

Nine independent portable reference kernels. This branch intentionally does not modify the open workshop PR or consumer games. Existing action/effect systems remain authoritative; these tools emit plans or receipts.

| Area | Module | Contract |
|---|---|---|
| 1 Rules compiler | declarative-rule-program.mjs | Typed scalar facts, bounded expression trees, validated operation signatures, deterministic ordered intentions, atomic failure. |
| 3 Multiscale simulation | aggregate-detail-transfer.mjs | Exact safe-integer aggregation and deterministic refinement with pinned identities and quantities. |
| 4 Emergent storytelling | observed-story-threads.mjs | Rank open observed events and trace known earlier causes, redact absent cause identifiers. |
| 6 Characters | constrained-character-traits.mjs | Bounded weighted backtracking over ordered trait slots and explicit prior facts. |
| 8 Animation | contact-sequence-plan.mjs | Minimum deviation sequence of compatible contact anchors with reach and consecutive step constraints. |
| 9 UI | interface-row-reconcile.mjs | Stable row ID/revision diff, anchor fallback and final indices. |
| 11 Visual identity | visual-family-tokens.mjs | Inherited scalar style tokens, locked identity attributes and validated variant overrides. |
| 13 Rendering | render-detail-budget.mjs | Minimum-detail reservation and bounded greedy marginal detail allocation under explicit cost budget. |
| 15 Audio | motif-layer-arrangement.mjs | Original caller-supplied note motifs, explicit random choices, integer timeline, transposition and layered gain. |

## Boundaries
- Rules compile to intentions, not game mutations. Context must be consumer-authorized; all referenced facts are required even for unrelated events at this stage. No arbitrary code evaluation, implicit RNG, trigger dispatch, ownership or effect lifecycle duplication. Arithmetic is finite JS number arithmetic and logical operands are eager. Consumer uses existing ActionSession/EffectSet for authoritative execution. Program is a reference closure, not a serialized native runtime.
- Aggregate quantities are nonnegative safe integers with explicit conserved keys. Pinned individuals remain exact; unpinned identities are supplied by the consumer and amounts are distributed evenly with deterministic remainder assignment. No inference of individual histories, correlations, spatial states, stochastic distribution or population dynamics. Preserve irreplaceable identities in the consumer.
- Story inputs are already authorized observations, not a full world event log. Known causes must precede effects strictly. Returned thread is evidence, not generated prose or an automatically awarded quest. Unknown cause IDs are never returned. Ranking uses supplied salience, not inferred narrative quality.
- Character choices require explicit earlier facts and a caller-owned integer RNG. Search can backtrack; weights guide traversal, not a guaranteed distribution conditioned on feasibility. No generated mesh or personality simulation. Compose with existing generation streams and workshop character assets.
- Contact planner assumes supplied anchor positions, one ordered contact stream and Euclidean distances, not physics, multi-limb stability, IK, orientation or animation playback. Consumer performs collision validation and actual pose realization. Hard cap on estimated pair checks.
- Row reconciliation assumes revision changes whenever content changes. Move indices describe snapshot differences, not sequential mutation instructions. Apply authoritative final order and use existing virtual-list and modal tools.
- Style resolution handles a single inheritance chain with explicit lock semantics; no shader or color-space generation. Style tokens are consumer-defined.
- Detail costs and quality are caller-provided estimates in consistent units; greedy adjacent upgrades are not globally optimal. No framerate claim, occlusion, engine LOD mutation or measured GPU time. On minimum-over-budget use consumer fallback; on search budget output remains within cost limit.
- Motif arranger emits note events only, no sound or existing song imitation. Use original supplied motifs and explicit seeded RNG; consumer handles tempo, playback, synth, crossfades and clipping. All motifs must evenly divide section length.

## Validation
`node --test tests/advanced-game-systems.test.mjs`
One shared test fixture checks nine contracts, including failures. Direct synchronous checks passed in development isolate; full Node/Godot CI and consumer adoption remain pending.

## Next
Add nested event-specific rule dependencies and a serializable IR, aggregate transition receipts and repeated conservation tests, story proposal adapter, character appearance compatibility, multi-limb contact scheduling and native realization, native row-diff adoption, style palette/material integration, target-device LOD calibration, and audio event realization using existing synth tools. Keep the modules independent; do not duplicate workshop primitives. Multiplayer, localization and accessibility-specific systems remain excluded.
