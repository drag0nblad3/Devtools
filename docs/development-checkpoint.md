# Current development checkpoint

- Branch devtools/runtime-planning, PR #3; main baseline 5b9bf1de3a7d99bd2929fcbe5633eacc4d3266cd. Continue game-agnostic optional tools; no current plans for multiplayer, localization or accessibility-specific tooling. No consumer changes/builds/releases or merge.
- Verified 620fee5855205c40604862b825e77531f5a036e7 full CI (gameplay foundations); dd218a316191233f39a2f7efe2b8ff196216d3f5 full CI (native/portable modal ownership, tap/drag/hold/pinch gesture tracking, native orbit camera, native/portable visual playback, ninth standalone profile).
- Added input router with generation cancellation, tagged owner receipts, emulated mouse suppression; hardened wrong-owner move/release at 480d729517e55b548586c32deaba601e250f5996. Toolkit passed.
- Added project-neutral manifest-driven scene regression CLI at 223fa02f41f847c99cbff4c9b0cd4f50e2e8a41f, strict errors, raw logs and per-case Linux user-data isolation. Toolkit passed. Camera obstacle/exclusion/overlap sphere-cast helper and native scene checks at e38c6e78551d8c03f78daca0ca79a03a6569704d; final full CI pending. Verify actual head and native results.
- Integration: docs/integration-presentation.md. Headless tests use synthetic InputEvent objects, actual Camera3D and logical portrait/landscape insets; no OS touch, device ergonomics, visual-quality or Android timing claims.
- Next: inventory/equipment/crafting on existing ledger; progression/reward/prerequisite graphs; procedural scenarios; asset loading; designer inspection; audio orchestration; contextual tutorials. Keep gameplay authority and balance in consumer, explicit receipts and seeded rules. No unnecessary engine wrappers.
- History: development-history.md; broader roadmap: roadmap.md.

- Verified 6e81f1d5df4352d8fa3f6eb3aeced9e1c8afcb5a full CI passed. Added native/portable atomic recipe execution using existing ledger, gross ingredient and output capacity checks. Verify CI.

- Added portable/native unique-instance loadout with tag constraints, atomic swaps, revisions and restore. Consumer owns actual inventory ownership. Verify CI.

- Added native/portable prerequisite DAGs and bounded seeded reward selection; no automatic currency/XP/grants. Verify CI.

- Added native/portable seeded connected scenario topology, optional loops, graph validation, BFS distance and bounded greedy spacing. 100-seed tests. Verify CI.

- Added native bounded asset request coordinator using Godot threaded ResourceLoader, priorities, cancellation, progress, retained-resource cache and actual resource fixture. Verify CI.

- Added native/portable contextual objectives with observed event predicates, sequence deduplication, optional skip/dismiss/restart and checkpoint closure. Verify CI.

- Added bounded native audio voice admission, group caps, priority steals, protected voices and expiry receipts. Actual playback and buses remain consumer engine responsibilities. Verify CI.

- Added opt-in debug-build-only designer inspection boundary, detached bounded receipts and explicit providers; no global reflection/UI or privileged policy access. Verify CI.

- Added content-progression and runtime-services native adoption profiles (eleven total); multi-fixture isolated smoke runner and integration guide. Latest native and clean profile CI pending.

- Added standalone native content transaction composition using ActionSession candidates (ledger recipe, unlock/payment, loadout and seeded reward); verifies failed late command rolls back state and RNG, then exact successful replay. Verify CI.
