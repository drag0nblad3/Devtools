# Advanced game systems — stage 6

Stage 5 at 15bcdaa1fea9d84793c349421e6bb3dd4d472eb1 passed Toolkit tests, Geometry/Godot import, and Advanced systems native smoke. New stage: three portable modules, two optional native modules, two executable examples, a native physics/grid check and a real-render gallery.

| Module | Purpose |
|---|---|
| region-member-migration.mjs | Transactional identity and resource transfer across aggregate/detail boundaries with dual revision checks. |
| long-note-timeline.mjs | Bounded offline per-note synthesis and global mixing; exceeds single-effect note and duration limits without another oscillator implementation. |
| narrative-offer-selection.mjs | Actor-known evidence gating, mutually exclusive conflicts, priority and capacity selection. |
| advanced_inventory_grid_view.gd | Native view-only colored grid with rectangular occupancy validation and cell requests. |
| advanced_terrain_contacts.gd | Bounded Godot physics ray batches returning real hit positions and normals. |

Run node --test tests/advanced-game-systems-stage6.test.mjs. The migration example performs 200 alternating pinned-member migrations, promoting and demoting the destination, conserving 50 food units and all three identities. Existing settlement-migration plans aggregate population movement; this module is explicitly the individual identity transfer boundary, not a competing policy. Explicit quantities are required for unpinned aggregate members; authoritative detailed or pinned records take precedence. Fixed roster except transfers, no births/deaths, no persistence IO or cross-region global uniqueness proof. Caller must authorize, validate global identity and atomically publish both returned snapshots; no external effects.

The original long score fixture generates 24 chords, 72 notes and 15 seconds at 24 kHz (360000 frames expected). Calls the existing synth per note and mixes in a single bounded output, then applies a common peak ceiling. Not streaming, not polyphonic playback scheduling, and not an existing-song imitation. Integer sample-boundary rounding, mono only, maximum 120 seconds, 10 seconds per note; sample-work counts not elapsed performance. No audition or aesthetic claims.

Narrative offer selection is greedy, not globally optimal; actor knowledge is caller-authorized, no hidden evidence, conflict keys are authored, no automatic quest grants or world mutation. Grid view is presentation-only with no custody, drag transaction, item labels, or touch-specific interaction; use authoritative inventory modules. Terrain ray queries use explicit mask and exclusions in a physics-safe context, do not imply continuous clearance or IK. No locomotion commit.

Native check: godot --headless --path godot-lab -s check_advanced_systems_stage6.gd. Gallery: run Godot with actual graphics context and -s advanced_systems_gallery.gd -- /absolute/output.png. Separate realization workflow captures a 960x600 screenshot and publishes an artifact, checks real floor ray hit/normal and grid validation. Gallery uses a deliberately simple primitive figure and attachment, not a production skinned character; actual capture and visual review pending. Software graphics timing is not Android timing.

Direct portable tests passed in isolate with a JSON-only structuredClone shim; full Node and native tests for this revision pending. Next: verify new workflows, review image, add skinned mesh realization and terrain contact sequences, regional population life events, richer narrative consequences and audio scheduling. Workshop PR #10 remains separate, no consumer projects changed.
