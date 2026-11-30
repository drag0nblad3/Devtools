# Devtools

Reusable, agent-first Godot 4.5 tooling for Android-oriented 3D games. The first adapters support Frostgame, BtechMobile and Sporelike. No game code, assets, signing credentials or rulebook text is bundled.

## Quick start

Requires Node.js 20+; validation also requires the project's supported Godot executable. Run from the toolkit checkout (or use an absolute path to the CLI).

    node bin/devtools.mjs plan Frostgame
    node bin/devtools.mjs check ../Frostgame
    node bin/devtools.mjs check ../BtechMobile
    node bin/devtools.mjs check ../Sporelike-
    node --test

The check command imports classes, runs available project-specific tests and smoke runs, fails on engine/script errors even with exit 0, and saves full logs in a temporary directory. Sporelike must complete three generation markers. Stops after first failure; no APK export, push, or release. Import writes the project's Godot cache. Linux saves/configs are isolated in temporary XDG directories; on Windows/macOS use a disposable test environment, since user data is not isolated there. Use only trusted checkouts: running a game executes its code. Specify an alternate Godot executable as the second argument if needed.

## 3D measurements

The CLI consumes existing game reports rather than changing their graphics or rule engines.

    node bin/devtools.mjs render render.log
    node bin/devtools.mjs compare-render before.log after.log "treasure_skirmish / balanced / 1280x720"
    node bin/devtools.mjs voxels voxels.log

See [3D workflow](docs/3d-workflow.md) for how to capture logs. Render comparisons require one row per log, matching graphics mode, and an explicit case label. Ensure scenario, camera, resolution, seed, renderer and device match; the label does not prove this. Primitive counts from the existing report are rounded to thousands. Xvfb wall time and draw counts are not Android device frame-time measurements. Voxel count is not triangle count or combat damage.

## Geometry construction and batch assets

    node bin/geometry.mjs batch examples/geometry.json ./generated-demo

Generate original closed meshes, seeded variants and discrete LODs from tapered, offset, twisted superellipse rings. Export OBJ plus an inspection manifest. See [geometry workflow](docs/geometry.md) and the independent Godot import fixture.

## Curved geometry and articulated models

    node bin/assembly.mjs examples/assembly.json godot-lab/assemblies

Combine arbitrary-axis sweep and ring meshes with named parent/child pivots, visual offsets, material roles and LODs. See [assemblies and turntable workflow](docs/assemblies.md) for Godot validation and captures.

## Procedural environments and static batching

    node bin/district.mjs gatehouse 7 godot-lab/districts/gatehouse

Generate concave extrusions, archways, stairs, wall openings, roofed structures and deterministic scatter. Export individual and material/chunk-batched meshes with matching triangle counts and bounds. See [district workflow](docs/districts.md).

## Real-renderer inspection and performance

The district lab captures before/after screenshots, contact sheets, rendering monitors and frame-time percentiles with a fixed reference camera. Use [performance lab](docs/performance-lab.md) for repeatable measurements and visual parity checks.

## Runtime building blocks

Screen-space LOD hysteresis, in-place articulated mesh switching, two-bone IK, gait trajectories and compressed scene baking. See [runtime primitives](docs/runtime.md) for integration constraints and Godot tests.

## Repeated scenery and adaptive quality

Chunk static repeated geometry into MultiMesh instances and recommend visual quality tiers based on sustained frame pressure. See [instancing and adaptive quality](docs/instancing.md).

## Feature-constrained simplification

Offline quadric-cost edge collapse for closed untextured triangle meshes, with sharp-edge protection, displacement bounds and topology checks. See [simplification](docs/simplification.md).

## Procedural material maps

Generate original tileable albedo, normal, ORM and height PNGs for six material families. See [materials](docs/materials.md).

## Seam-consistent terrain and scatter

Generate deterministic heightfield chunks with world UVs, matching edge normals and slope-filtered cross-chunk scatter. See [terrain](docs/terrain.md).

## Portable asset gallery

Check generated mesh and texture imports and render material swatches, terrain/scatter, and simplification comparisons. See [portable gallery](docs/portable-gallery.md).

## Procedural audio

Generate original layered, seeded PCM16 sound effects and inspect duration, peak and RMS metrics. See [audio](docs/audio.md).

## Verified portable packs

Create explicitly allowlisted, reproducible asset bundles and verify SHA-256 integrity before importing. See [asset packs](docs/asset-packs.md).

## Portable animation clips

Validated quaternion tracks, looping and blend sampling, event marker windows and a Godot Animation adapter. See [animation](docs/animation.md).

## Responsive UI auditing

Apply explicit safe-area insets, audit touch targets and overlaps, and capture portrait/landscape/tablet/desktop fixtures. See [UI audit](docs/ui-audit.md).

## Pathfinding and routing

Deterministic weighted grids, A*/Dijkstra, resumable search, coarse corridor refinement and multi-goal flow fields. See [pathfinding](docs/pathfinding.md) and `node bin/pathbench.mjs`.

## Spatial queries and native Godot routing

Spatial hash, bounded LRU, cooperative scheduler and native weighted A* with work slicing. See [spatial tools](docs/spatial.md).

## Efficient coding and planning

Bounded source inventory, compact failure logs, dependency-aware work planning, change-based test suggestions and checkpoint convention. See [efficient development](docs/efficient-development.md).

## Repeated queries and low-noise profiling

Revision-bound route service, component rejection, route/flow caches and native Godot aggregate hotspot timing. See [optimization](docs/optimization.md).

## Incremental generation

Content-addressed, integrity-checked asset cache with explicit generator dependencies. See [incremental assets](docs/incremental-assets.md).

## Branching assets and UV projection

Generate seeded recursive organic or structural branch meshes with hierarchy metadata, tips and repeat UVs. See [branching](docs/branching.md).

## Pooled effects and spring motion

Bounded deterministic MultiMesh bursts and exact critically damped scalar/vector spring helpers. See [effects](docs/effects.md).

## Background routing

Persistent native Godot worker, bounded queues, snapshot isolation and revision-based invalidation. See [background jobs](docs/background-jobs.md).

## Layered graph and portal routing

Exact directed 3D graph routes and cached region-local paths through explicit portals. See [graph routing](docs/graph-routing.md).

## Performance regression gates

Compare equivalent benchmark reports with explicit metric budgets and correctness guards. See [regression](docs/regression.md).

## Native directed graphs

Godot sliced graph A* for layered surfaces and arbitrary explicit directed edges. See [native graph](docs/native-graph.md).

## Visual locomotion

World-space foot locking, bounded swing scheduling and terrain-target IK integration. See [gait](docs/gait.md).

## Deterministic simulation and replay

Seeded trial orchestration, state fingerprints, replay divergence checks and compact batch statistics. See [simulation](docs/simulation.md).

## Seamless ambience

Original periodic wind, water and machinery loops with WAV export and Godot loop adapter. See [ambient](docs/ambient.md).

## Physical simulation reference

Analytic trajectories, continuous sphere sweeps, impulses, plane bounces and fixed-step scheduling. See [physics](docs/physics.md).

## AI decision making

Explainable utility policies, controlled seeded variation, exact fact planning and bounded forward lookahead. See [decision](docs/decision.md).

## Native physics queries and utility AI

Ground and swept-sphere queries against real physics shapes; native explainable utility policy with bounded choice variation. See [native physics and AI](docs/native-physics-ai.md).

## Comparative AI and physics validation

Paired-seed AI comparisons, explicit failed-trial reporting and native rigid-body smoke testing. See [policy comparison](docs/policy-comparison.md).

## Structural and constraint simulation

Directed support cascades, compliant point-particle constraints and bounded AABB broadphase. See [advanced physics](docs/advanced-physics.md).

## Coordinated AI

Optimal task allocation with idle options, bounded observation memory and approximate threat influence. See [coordination](docs/coordination.md).

## Shared native navigation snapshots

Reuse validated CSR adjacency across directed graph searches and background jobs. See [shared graph](docs/shared-graph.md).

## Parallel playtests

Independent Node worker threads, deterministic trial ordering and serial-equivalent aggregation. See [parallel simulation](docs/parallel-simulation.md).

## Native advanced simulation

Packed-array support cascades and coordinated task assignment, with headless Godot tests. See [native simulation](docs/native-advanced-sim.md).

## Runtime navigation and tactical planning

Shared native goal fields, sliced beam lookahead, opponent/chance search and physics-aware traversal probes. See [goal fields](docs/goal-fields.md), [tactical planning](docs/tactical-planning.md), and [traversal probes](docs/traversal-probe.md).

## Decentralized agent AI

Per-agent observation memory, explicit communication, personal goals and private action planning. Portable JS and sliced native Godot planners; see [local agents](docs/local-agents.md) and [native local agents](docs/native-local-agents.md).

## Agent use

Read AGENTS.md and [the quick tool index](docs/tool-index.md), then the relevant skill; avoid loading all docs. Reference this toolkit by a pinned revision from a game project; the first release does not require installing a Godot addon. Keep local game-specific adapters separate. No changes are made to consumer repositories by installing this toolkit.

## Roadmap

1. Cross-project check runner and existing 3D metrics ingestion (this change).
2. Shared real-renderer scene probe with frame-time percentiles, node/mesh/material inventory, bounding boxes and explicit per-platform budgets.
3. Deterministic mesh/LOD, scene baking and MultiMesh tooling, with round-trip geometry and pivot checks.
4. Camera and mobile safe-area test harness, screenshot/contact sheets and visual regressions.
5. Procedural prop, terrain and articulated model libraries with game adapters.
6. Benchmark baselines, batch model review and opt-in CI integration.

## Emergent simulation systems

Deterministic local-agent scheduling, spatial sensory events and conservative 2D/3D diffusion fields. See [emergent systems](docs/emergent-systems.md).

## Local physical contacts

Bounded deterministic 3D sphere contact resolution with residual reporting; 300-agent replay workload. See [local contacts](docs/local-contacts.md).

## Private exploration and individual learning

Sparse observed-cell maps, frontier navigation and bounded contextual reward learning. See [learning and memory](docs/learning-memory.md).

## Local motion and granular transport

Predictive local disc steering, explicit conflict/budget reporting and deterministic discrete material settling. See [local motion and material](docs/local-motion-material.md).

## Causal simulation diagnostics

Fixed-capacity event traces with actor/kind filters, explicit causal links and eviction reporting. See [event trace](docs/event-trace.md).

## Sparse environmental transport

Atomic sliced diffusion and directional drift over active cells, with dynamic barriers and explicit capacity limits. See [sparse field](docs/sparse-field.md).

## Versioned simulation checkpoints

Integrity-checked deterministic sessions and explicit restoration of scheduler, granular material and learned preferences. See [checkpoint](docs/checkpoint.md).

## Resource transactions and adaptive work

Atomic resource exchange, individual need meters with hysteresis, weighted resumable work budgets and opt-in timing feedback. See [resources and budgets](docs/resources-budgets.md).

## Native population scheduling

Indexed due-time Godot scheduling and a 1,000-agent cadence and fairness regression. See [native agent clock](docs/native-agent-clock.md).

## Delayed events and frictional contact response

Serializable indexed event agenda and bounded translational normal/friction impulse solver. See [event agenda and contact response](docs/event-agenda-contact.md).

## Incremental state and packed entity storage

Atomic revisioned record deltas, bounded history, dense numeric columns and revision-bound entity queries. See [state and entities](docs/state-entity.md).

## Moving 3D objects and behavior states

Dynamic multi-cell AABB index with bounded proximity queries, segment tests and serializable receipt-driven state machines. See [spatial and behavior](docs/spatial-behavior.md).

## Native spatial queries and dependency jobs

Moving 3D point index with oracle validation and bounded DAG-aware cooperative execution. See [native spatial queries and jobs](docs/native-spatial-jobs.md).

## World streaming coordination

Independent chunk generation seeds, bounded residency planning, multiple observers and stale-load rejection. See [world chunks](docs/chunk-stream.md).

## Parameter experiments and nested profiling

Seed-matched parameter candidate evaluation with independent holdout, and bounded inclusive/exclusive cost traces. See [tuning and profiling](docs/tuning-profiling.md).

## Native entities and dirty records

Packed Godot numeric entity table with atomic writes and coalescing revisioned dirty IDs. See [native entities](docs/native-entities.md).

## Reusable background worker execution

Persistent Godot numeric workers and dynamic Node worker mapping with bounded queues and result validation. See [general workers](docs/general-workers.md).

## Cross-project tool adoption

Read-only transitive runtime bundle planning and destination drift checks. See [tool bundle](docs/tool-bundle.md).

## Numeric changes and rendering snapshots

Lossless typed numeric patches and a native stable-ID presentation interpolation bridge. See [numeric state](docs/numeric-state.md).

## Native runtime composition

End-to-end 1,000-entity example combining staggered decisions, three worker threads, deterministic publication and render interpolation. See [runtime pipeline](docs/runtime-pipeline.md).

## Native agent persistence

Versioned private AI checkpoints with exact RNG and pending receipt restoration. See [native checkpoints](docs/native-checkpoints.md).

## Native sparse environmental fields

Bounded active-cell directional transport with atomic publication and Variant checkpoints. See [native sparse field](docs/native-sparse-field.md).

## Simulation levels of detail

Deterministic optional refresh cadence with observer-distance hysteresis and critical wakeups. See [simulation detail](docs/simulation-detail.md).

Portal routing now supports fixed-topology incremental cost changes with regional cache invalidation and exact shortest paths. See [graph routing](docs/graph-routing.md).

## Bounded behavior trees

Iterative memory sequence/selector trees with explicit external action receipts. See [behavior trees](docs/behavior-tree.md).

## Persistent collision candidates

Incremental fat-bound broadphase with conservative adjacency and exact AABB filtering. See [persistent broadphase](docs/persistent-broadphase.md).

## Material mobility and fatigue

Per-material discrete fall/slide mobility and persistent load-ratio damage tracking. See [material fatigue](docs/material-fatigue.md).

Native Godot memory behavior trees now support bounded iterative traversal and external action receipts. See [native behavior trees](docs/native-behavior-tree.md).

## Subjective uncertainty and risk

Per-individual hypothesis probabilities, explicit evidence and downside-aware utility ranking. See [uncertain decisions](docs/uncertain-decision.md).

Native private reward learning with checkpointed estimates and action receipts. See [native individual learning](docs/native-individual-learning.md).

## Local resource reservations and native profiling

Atomic expiring reservations, owner-checked receipts and native nested exclusive-time profiling. See [leases and profiling](docs/leases-profiling.md).

## Local resource access integration fixture

Thousand-agent local competition using expiring claims, private learning, conserved resource transfers and bounded diagnostics. See [local exchange](docs/local-exchange.md).

## Native individual needs

Godot continuous meters, urgency hysteresis, atomic endpoint effects and Variant restore. See [native needs](docs/native-needs.md).

## Reproducibility and tool adoption diagnostics

First replay divergence, bounded state comparisons and revision-pinned read-only dependency locks. See [replay and tool locks](docs/replay-tool-lock.md).

## Native delayed events and local reservations

Indexed native event queue and atomic exclusive resource claims with bounded expiry. See [native event leases](docs/native-event-leases.md).
