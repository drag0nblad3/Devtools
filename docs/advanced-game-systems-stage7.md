# Advanced game systems — stage 7

Stage 6 at f8659cf19c56799de1f14da508d85771d6623579 passed all four CI workflows, including actual graphics capture (advanced-gallery artifact, run 47490102653). No visual quality review was performed.

| Module | Purpose |
|---|---|
| region-life-event.mjs | Birth/death transfer with explicit external quantities, existing migration and revision authority. |
| contact-pose-candidates.mjs | Bounded enumeration of exclusive anchors and support-valid poses for temporal contact planning. |
| narrative-consequences.mjs | Known-evidence-gated consequences, deterministic intents and replay receipt proposals. |
| joint-influence-weights.mjs | Four normalized distance/radius-based skin influences per vertex. |

Run node --test tests/advanced-game-systems-stage7.test.mjs. The birth/death regression tracks explicit inflows/outflows across 100 mixed-detail cycles. Contact test composes anchor options, candidate enumeration and temporal planning.

Life events do not infer vital rates or inheritance: use consumer population-process, demography, estate and resource rules. Birth supplies quantities; death exports them to caller ledger. Caller checks global uniqueness, replay and publishes state and external receipts atomically. Aggregate unpinned death requires explicit authorized quantities. Contact enumeration stops with no poses if budget or pose cap is reached; no continuous clearance, IK or balance guarantee. Consequences are proposals only; persist receipts after successful atomic effects, not before. Caller authorizes observed events, effect parameters and visibility. Skin weighting is a heuristic, not anatomical deformation optimization.

Direct portable checks passed with a JSON-only structuredClone substitute; actual Node integration CI pending. No consumer changes or merge.

## Native realization

Two optional native modules: advanced_skin_surface.gd creates a validated ArrayMesh from caller geometry and four packed influences; advanced_music_players.gd applies the existing audio_mix.gd gain receipts to existing AudioStreamPlayers. The new smoke test builds and binds a two-bone Skeleton3D, sets a pose and checks skin metadata, applies equal-power crossfade gains, and rejects incomplete player bindings before mutation. Run godot --headless --path godot-lab -s check_advanced_systems_stage7.gd. The realization workflow runs it alongside the earlier physics and render checks.

No visual deformation quality or audible playback is asserted. The surface builder requires authored geometry, indices, normals, and rig rest transforms. It does not duplicate the workshop glTF export pipeline. Audio gain floor is -80 dB; consumer owns hard mute, playback timing, start/stop, loading, and buses.

## Adoption notes

Copy only selected roots plus explicit local imports, or use the existing tool-bundle and lock tooling. Preserve authoritative action, resource and checkpoint boundaries. Treat all native adapters as optional main-thread presentation; nothing is an autoload. No consumer changes. Full new native CI is pending at commit.
