# Executable adoption profiles

Start with a small capability instead of importing all DevTools. These presets are maintained entry points, not mandatory dependencies or game-specific implementations.

    node bin/adopt.mjs list
    node bin/adopt.mjs plan . tactical-navigation native ../SomeGame "$(git rev-parse HEAD)"
    node bin/adopt.mjs plan . local-ecology both - "$(git rev-parse HEAD)" > /tmp/devtools-plan.json

Native includes only Godot scripts; reference includes portable Node modules; both includes both. The planner resolves transitive local literal dependencies, reports missing/different/identical destination files, supplies a pack recipe and optionally produces a lock with a caller-verified commit SHA. No install or modification of consumer. Review external imports, dynamic references, paths and acceptance checks. Use pack for staging as described in integration-guide.md. The test resolves every profile against actual source and verifies one staged native bundle.

Suggested starting profiles: tactical-navigation for Frostgame, physical-world for BtechMobile, threaded-simulation/crowd-presentation for Sporelike, local-ecology for Antfarm. These are recommendations, not verified game integrations. Select one narrow profile first, inspect the actual consumer, and omit modules not required. Combine profiles only by explicitly reviewing union roots with the lower-level bundle planner.

    node --test tests/adoption-profiles.test.mjs tests/documentation-index.test.mjs

See [standalone adoption smoke tests](adoption-smoke.md) for native execution outside the toolkit lab.

For reusable save, command and effect systems start with `gameplay-foundations`; portable reference mode also includes content schema validation and gameplay regression. See [gameplay adapter guide](integration-gameplay.md).

For touch/modal routing, camera and playback, see the [player-presentation profile guide](integration-presentation.md).

For content-driven mechanics, `content-progression` includes recipes, equipment slots, prerequisite and reward tools, contextual objectives and scenario graphs. `runtime-services` is native-only (reference mode intentionally has no portable roots); use native mode for asset requests, audio admission and debug inspection. See [content and runtime services integration](integration-content-services.md).

For deeper procedural authoring and validated runtime realization, see the [procedural-generation profile](procedural-generation.md). Most of its generation algorithms are portable offline modules; native mode includes topology and occupancy geometry.

For settlement, maintenance, supply and independent economic decisions, use `societal-development reference` for the portable kernels. Native mode supplies only existing Godot ledger, leases and event scheduling support; it does not implement the entire societal suite. See [societal lifecycle](societal-lifecycle.md) and [decentralized development](decentralized-development.md). Review individual roots before adoption.

For the optional workshop authoring controls, use `workshop-authoring` (native: five Godot controls; reference: seventeen explicit portable roots plus dependencies). See [workshop adoption and recovery](workshop-adoption-recovery.md) for boundaries, selective bundles, and validation gates. The native profile has four standalone smoke fixtures; no JS-to-Godot parity claim.

The local-ecology reference profile includes optional evolving terrain, region storage, deterministic feature workers and living ecosystem processes. An isolated staged reference test covers the landscape, region-file recovery and real Node worker execution; native profile remains the existing local-agent/runtime composition. For details see [living-landscape](living-landscape.md).

The local-ecology reference bundle now stages the complex food web and individual-process kernels as well as immutable region generation storage; the isolated package test expects 31 cases. Physical-world native adoption adds the voxel-window worker/realization fixture using existing numeric worker pool. Native ecology parity remains limited to earlier local-agent tools; no individual life-cycle runtime integration is claimed.

## Unified catalog and developer assurance
    node bin/adopt.mjs list-all
    node bin/adoption-advisor.mjs ../SomeGame reference 'combat rules' 'performance'
    node bin/adopt.mjs plan-any . development-assurance reference - "$(git rev-parse HEAD)"
The advisor ranks explicit capability hints and bounded source evidence from a tracked local consumer checkout. It never installs or rewrites files. plan-any resolves the general and advanced catalogs using their existing lock and bundle implementation. development-assurance is reference-only and has a standalone Node fixture, not a native smoke script. Select the profile mode explicitly.
