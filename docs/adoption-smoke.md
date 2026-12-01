# Standalone adoption smoke tests

The profile planner verifies dependency closure and pack integrity. This command executes a native fixture in a fresh minimal Godot project containing only the profile runtime scripts and a known test adapter:

    node bin/adoption-smoke.mjs . local-ecology
    node bin/adoption-smoke.mjs . threaded-simulation
    node bin/adoption-smoke.mjs . independent-agents
    node bin/adoption-smoke.mjs . tactical-navigation
    node bin/adoption-smoke.mjs . physical-world
    node bin/adoption-smoke.mjs . crowd-presentation
    node bin/adoption-smoke.mjs . runtime-diagnostics
    node bin/adoption-smoke.mjs . gameplay-foundations
    node bin/adoption-smoke.mjs . player-presentation
    node bin/adoption-smoke.mjs . content-progression
    node bin/adoption-smoke.mjs . runtime-services
    node bin/adoption-smoke.mjs . procedural-generation

Optional last argument selects the Godot executable. No consumer checkout is read or modified. Temporary project and engine log paths are reported; delete them when finished. Failed native execution prints a bounded tail of the engine log for CI diagnosis. A 120-second process timeout, exit status, marker and script errors are checked. Linux user directories are isolated. Run only trusted toolkit code. The pack is verified before adding project and fixture files; the resulting project is no longer a pristine pack.

The local-ecology fixture demonstrates private knowledge, bounded scheduling, real reservation conflicts, conservative resource transfers, needs and action receipts. Three agents across four ticks should produce four transfers, four conflicts and four unknown-target decisions while conserving four units. Ledger and lease restore are checked. This is a synthetic example, not a game or a fairness claim.

CI stages all twelve native profiles independently, including physical-world, crowd-presentation and runtime-diagnostics. The physical-world fixture checks collapse/index handoff and timing; it preloads physics queries but does not replace actual scene physics tests. Crowd fixture validates script composition and static mesh grouping, not renderer performance. These tests demonstrate standalone dependency closure, not compatibility with a particular consumer. See [integration guide](integration-guide.md) and [adoption profiles](adoption-profiles.md).

Gameplay foundations stages native save, action and effect modules; validates a completed-state save and exact continuation after restoration in a fresh minimal project.

Player presentation uses a real Camera3D and synthetic input events; see integration-presentation.md.

The content-progression and runtime-services profiles run multiple independent fixtures from the same verified staged bundle; each has a separate process, timeout, log and Linux user directory. These check the individual module contracts and dependency closure, not a full cross-system consumer integration.

Procedural generation independently stages native topology and occupancy geometry; a separate CI step exports a portable curated portfolio and checks native rectangle parity and physical collision. See procedural-generation.md.

Workshop authoring: `node bin/adoption-smoke.mjs . workshop-authoring` stages the five native controls and runs the virtual-list, slot-drop, property-inspector and graph/brush proposal fixtures. These exercise callbacks and configuration, not actual device gestures or rendered appearance.

The workshop authoring reference-only package test in tests/adoption-profiles.test.mjs stages and verifies the dependency closure and runs the integrated editor example in a disposable Node consumer layout; it complements the separate Godot smoke profile.
