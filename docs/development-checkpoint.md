# Current development checkpoint

- Branch devtools/runtime-planning, PR #3; main baseline 5b9bf1de3a7d99bd2929fcbe5633eacc4d3266cd. User wants overall continued development and deeper procedural content generation. Keep tools optional, game-agnostic and consumer-rule-driven. No multiplayer, localization, accessibility-specific tooling, consumer modifications, builds/releases or merge.
- Verified both workflows at 412ef8d672e5389ae222b93a3be6fba2e4b31afa (all twelve profiles and cross-language procedural pack). Verified both at debc4722da9bfb9b05332f25bb710401930dd35f (dirty constraint worklist, asset handoff, audio mix, layered layout, ramp geometry).
- Constraint worklist opt-in preserves original full-sweep default. At e71e899ec485fd5fcb49d5df497d1399ef31a54d, exact assignment parity, 240-variable chain workload 505976 -> 3660 compatibility checks, 241 nodes, 48 mixed scoped/cyclic seed comparisons, all 448 Toolkit tests passed. This is operation count, not elapsed time or mobile speed.
- New runtime services: generation-safe asset group handoff with required/optional/fallback semantics and stale drain; audio equal-power crossfade/duck tokens. Both full CI passed. Debug overlay batches explicit permitted line/point snapshots, disabled release; initial native error was nonexistent ImmediateMesh.surface_get_array_len, fixed at 616fc8347e2284c96e4210c3df42dac96c14599a (Toolkit passed, final native pending).
- Procedural additions: 20 three-layer seeded layouts and aligned connector reservations (not physical openings), native straight slope-limited deck (real raycasts passed), selective pipeline LRU cache and typed modular socket assembly (Toolkit passed). Native modular pivot realization + cross-language hierarchy fixture at 0ff3b241c4f7195d0474cd51e454d823672d6233; latest full CI pending. Twelve profiles remain; procedural and runtime-services expanded.
- Next verify actual head and latest native/portable CI; deepen layered geometry with explicit landing/opening/headroom audit, semantic dependency/mission and ecology generation, procedural materials, visual galleries and actual designer inspection UI. Explore real integrated use only with consumer approval. Avoid unmeasured optimizations and unnecessary engine duplication.
- History: development-history.md; procedural guide: procedural-generation.md; runtime guide: integration-content-services.md.

- Verified both workflows at 615f3c789a4468d8e0d8f041f312f1c1927e5674, including modular realization. Added constrained semantic relationship networks with asymmetric types, reciprocal labels, degree quotas and pins. Verify CI.

- Added bounded procedural objective network generator with monotonic capabilities, mandatory tasks, costs, task-count constraints, seeded search and sufficient DAG receipt. Verify CI.

- Added seeded habitat and resource initialization with environmental suitability, shared site capacity and explicit shortfalls; no implied ecology dynamics. Verify CI.

- Added native straight stair geometry, bounded rise/tread/step checks, sampled real support and capsule headroom checks, standalone fixture. Verify CI.

- Added exact slab opening union cuts, footprint support and connected landing audits, merged region output with atomic failure. Verify Toolkit.

- Added coordinated material families reusing existing periodic texture maps, palette anchors, named variation, explicit periodic wear masks and roughness/metallic overlays. Verify Toolkit.

- Added offline HTML content gallery with exact grid/RGB previews, safe labels, bounded output and example portfolio/material CLI. Verify Toolkit.

- Added exact integral capacitated matching with residual rerouting, min-cut shortfall certificate and explicit budget. Exhaustive tiny oracle. Verify Toolkit.

- Added cross-language two-floor opening + staircase physical integration (portable/native partition parity, clear with opening and blocked without), and actual gallery CLI smoke. Verify CI.

- Added integrated semantic/ecology authoring pipeline fixture, ten seeds, conserved ledger transfers and explicitly scoped individual observations. Verify Toolkit.

- Added mutable integer weighted Fenwick index and opt-in indexed habitat selection; exact linear-draw parity and eight seeded 400-site/600-unit operation-count fixtures. Verify Toolkit.
