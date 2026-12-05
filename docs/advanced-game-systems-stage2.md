# Advanced game systems — stage 2

Ten new independent/composed portable reference tools. Stage 1 PR #11 head 0b9b9a0edb44059a5126f66653f99eb76f5729bb passed Toolkit and Geometry/Godot workflows before this stage.

| Area | Module | Contract |
|---|---|---|
| Rules | rule-source-partition.mjs | Normalize a bounded JSON rule source into a deterministic event-indexed versioned packet with event-local fact and operation declarations. |
| Rules | event-rule-program.mjs | Compile each event with the existing typed compiler; serialize normalized source, revalidate on load and evaluate only the selected event. |
| Simulation | detail-transition-policy.mjs | Revisioned detail transition proposals, hysteresis, cooldown, pinned population and explicit individual budget. |
| Narrative | story-objective-proposals.mjs | Convert observed story threads into capability-gated objective proposals with known evidence and stable deduplication IDs. |
| Character | character-equipment-fit.mjs | Greedy body-compatible part selection using multi-slot capacity and explicit priorities. |
| Animation | limb-contact-schedule.mjs | Bounded exact per-frame unique-anchor assignment and minimum support count. |
| Interface | inventory-grid-placement.mjs | Rectangular occupancy, blocked cells, drag/rotation preview and conflict receipt. |
| Style | style-part-assignment.mjs | Weighted role-specific selection from compatible family-token parts. |
| Rendering | quality-budget-feedback.mjs | Measured sample p95/median and bounded feedback recommendation with deadband. |
| Audio | harmonic-progression-plan.mjs | Weighted chord graph walk with backwards reachability pruning dead ends. |

## Composition and limits

Rule packet is normalized declarative source, not executable bytecode; load revalidates through the stage 1 compiler. No ownership, RNG, mutation, or runtime dispatch; consumer-authorized contexts only. No required facts from unrelated events. Eager expression evaluation and exact scalar types unchanged. Packet not signed; do not trust it as proof of authorization. This stage adds no second rule evaluator.

Detail policy never alters populations. Counts include pinned individuals, even in aggregate mode; caller applies proposals against expected revision, maintains real identity and accounting, and reruns if counts change. Over-budget may be unavoidable under cooldown, pinned floor or change cap. Demotions can be forced below the importance threshold by budget pressure; promotion is greedy, not optimal. Use aggregate-detail-transfer for exact quantities. No time-step or hardware claim.

Story proposals use observed thread records and explicit template capabilities only. They do not grant objectives, check real reachability or expose undisclosed participants; caller owns feasibility and persistence. Character fit is an optional appearance/equipment selector, not authoritative inventory custody or a globally optimal combinatorial solver. Slot capacities may represent body sockets. The limb planner uses caller-provided feasible options; support count is not balance, and frames are independent (no continuity, IK, collision or forces). The grid validates rectangular geometry, not actual authorization, item shape metadata or rotation permission. New-item dimensions and revision come from the authoritative consumer; apply proposals atomically and do not treat client-supplied revision as authority. Use existing inventory and drag transaction helpers for custody.

Style parts are consumer-authored and chosen per role; no generated mesh or mutual compatibility across parts. Quality feedback uses comparable measured samples (same device/settings/workload); caller manages windows, cooldown and actual LOD. It does not measure rendering or guarantee target frame time. Chord pitch classes and graph are caller-supplied original musical data; no audio playback, note voicing, existing-song imitation or harmonic quality guarantee. Combine original motifs and existing synthesis tools.

## Validation
Run node --test tests/advanced-game-systems-stage2.test.mjs and full node --test. Direct synchronous checks of nine new standalone functions passed in development isolate. The new Node fixture also exercises actual event compiler imports/roundtrip and 100 conserved aggregate roundtrips; full Node/Godot CI pending at commit creation.

## Next stage
Add explicit rule ownership/provenance and action-session adapter examples, aggregate distributions and identity persistence, quest lifecycle and feasibility, character attachment geometry, temporal contact continuity, grid revision authority, coordinated style materials, quality feedback with measured workload examples, and original motif voicing/event scheduling. Maintain independent adoption roots; no consumer changes or builds. Separate workshop PR remains untouched.
