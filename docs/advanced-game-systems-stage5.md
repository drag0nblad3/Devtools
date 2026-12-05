# Advanced game systems — stage 5

Stage 4 at 6c4c8858b171cb51464f47290f4abc811f5505a4 passed both Toolkit and Geometry/Godot workflows. Stage 5 adds three portable kernels, three optional native adapters, two integrated examples and regression fixtures.

| Module | Contract |
|---|---|
| region-stock-update.mjs | Revisioned external production/consumption of one quantity; preserves pinned amounts and unrelated quantities, redistributes unpinned detailed stock with existing allocator. |
| contact-anchor-options.mjs | Candidate contact options from supplied reachable points and surface normals. |
| event-music-cue.mjs | Prioritized cue proposals at bar boundaries after minimum hold, with request expiry. |
| advanced_sheet_view.gd | Reusable Godot VBoxContainer, retained row controls, section request signal, stale revision rejection. |
| advanced_socket_view.gd | Validate then apply rigid local transforms to existing typed Node3D targets. |
| advanced_impostor_selector.gd | Native angular selection and hysteresis over explicit directional views. |

## Composition

Run node --test tests/advanced-game-systems-stage5.test.mjs. The regional example uses SimulationSession, existing checkpoint integrity, actual seed-dependent production and consumption, and alternating simulation modes. Eight 250-tick tests split at 73, compare restored and uninterrupted state, verify 25 transitions and pinned stock. Fixed roster and one conserved resource, no calibrated economy, birth/death or modeled individual decisions. Offscreen stock distribution is reconstructed, not retained. Stock updates require trusted aggregation/allocation; caller supplies authorized external flow. No claim of runtime speedup. The rules/story demo connects observed historical evidence, capability-gated objective proposal and route, typed compilation, owned sources, atomic handler batch, objective completion and authoritative undo. The toy repair action is illustrative, not a new game rule or automatic objective grant.

Contact anchor generation uses a Euclidean point distance and Y-up normal threshold only; it does not perform raycasts, limb IK, collision or balance. Caller supplies candidate observations. Music cue proposals are not sound playback; use a trusted current cue and clock, revalidate at publication. The native sheet adapter is presentation only; no input ownership, virtual scrolling, or claim of visual quality. Socket transforms assume parent-local coordinates, no physics or skinning. Native impostor selector does not bake images or change nodes. Main-thread application required. No dependency on workshop PR #10, no consumer changes, and no new required autoload.

Native check: godot --headless --path godot-lab -s check_advanced_systems_native.gd. New path-filtered workflow is separate from shared geometry workflow to avoid interfering with workshop changes. Direct portable checks passed with a JSON-only clone shim; actual Node integration and Godot smoke tests not yet run at commit creation. Next: verify all CI, add engine rendering examples, wire real terrain contacts and audio cue playback, improve regional sparse persistence and adoption guides.
