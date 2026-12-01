# Practical integration guide

## Safe adoption

1. Read consumer AGENTS.md/CLAUDE.md, actual tests, engine version and branch. Identify one problem and a correctness oracle.
2. Pin a trusted DevTools commit using git rev-parse HEAD. Do not automatically import moving main.
3. Select entry points in [choosing tools](choosing-tools.md); run the [bundle planner](tool-bundle.md) against consumer root. Review missing/different files, external imports and dynamic dependencies.
4. Stage reviewed files in a new directory using pack. Preserve Godot runtime/ paths (res://runtime/ preloads) and JS lib/ relative structure. If another directory is required, explicitly adjust all references.
5. Write a thin consumer adapter. Keep actual rule authority, perception and save boundaries in the game.
6. Add consumer smoke tests, paired reference comparisons and stale/cancellation/failure checks. Measure performance on target hardware.
7. Record source lock, adapter paths, measured results and rollback switch. Review and merge in consumer only with authorization.

Example from a pinned toolkit checkout (new staging directory):

    node bin/tool-bundle.mjs . ../SomeGame godot-lab/runtime/local_agent.gd godot-lab/runtime/agent_clock.gd > /tmp/devtools-plan.json
    node -e 'const fs=require("node:fs");fs.writeFileSync("/tmp/devtools-recipe.json",JSON.stringify(JSON.parse(fs.readFileSync("/tmp/devtools-plan.json")).recipe))'
    node bin/pack.mjs create . /tmp/devtools-recipe.json /tmp/devtools-reviewed-bundle
    node bin/pack.mjs verify /tmp/devtools-reviewed-bundle
    node bin/tool-lock.mjs create . "$(git rev-parse HEAD)" godot-lab/runtime/local_agent.gd godot-lab/runtime/agent_clock.gd > /tmp/devtools-lock.json

After explicit integration, audit destination against the same checkout/lock. Hashes detect bytes and revision drift, not behavioral compatibility.

## Faster starting point

Use [executable adoption profiles](adoption-profiles.md) to generate a reviewed dependency plan and lock in one command. Profiles are optional and never install automatically.

## Runtime phase pattern

At a fixed simulation tick: expire due events and reservations; collect permitted observations; run due individual decisions; validate/execute proposals; integrate physics/resources; finish bounded jobs; publish completed revision; render last completed state with interpolation. Phases may span frames but mandatory state cannot be silently skipped. Workers use detached data or immutable graph snapshots; scene changes stay on main thread. Collect by stable IDs, not completion order; cancel stale work. See [native pipeline](runtime-pipeline.md).

## Suggested project adoption paths

These recommendations have not been verified against current consumer source.

| Project | Start with | Next | Acceptance checks |
|---|---|---|---|
| Frostgame | graph_snapshot, graph_route, route_worker, traversal_probe | beam_planner, utility_ai, goal_field | Exact movement cost/legality, explicit floor links, stale-turn rejection, AI variety |
| BtechMobile | support_cascade, physics_queries, spatial_points | native profiler; portable fatigue and broadphase oracles | Existing damage rules, collapse parity, navigation invalidation |
| Sporelike | numeric_worker_pool, position_snapshots, static_instances | local_steering, simulation_detail, agent_clock | Seeded generation, stable identity, crowd motion, visual quality and mobile p95 |
| Antfarm | agent_clock, local_agent, needs, individual_learning, sparse_field | resource_leases, event_agenda, entity_table, numeric_worker_pool | Individual observations/rewards, mass conservation, natural failure, repeat seeds and save parity |

Inspect actual game before adopting. Existing rules/units are authority. Browser consumers need review of Node-only imports.

## Acceptance checklist

Compare old/new results with identical seeds and inputs. Test unreachable, budget, invalid, stale, cancellation, duplicate IDs and restart. Check for privileged knowledge leaks. Validate deterministic publication regardless of worker completion order. Restore pending actions together with external execution state or save at a safe boundary. Test clean consumer checkout. Compare same device, scenario, renderer, viewport and quality; don't equate headless timings or counts with Android frame time.

## Concrete adapter recipes

- [Game-level rules, saves and content](integration-gameplay.md): transactions, effects, migrations and command regression.

- [Individual simulation and local knowledge](integration-agents.md): bounded planning, actual action receipts, learning and needs.
- [Tactical navigation and movement](integration-navigation.md): grid vs layered graphs, sliced searches and revision-safe speculation.
- [Threaded simulation and rendering](integration-runtime.md): publication barriers, pure kernels and stable IDs.
- [Validation and integration evidence](integration-validation.md): project-specific acceptance criteria, profiling and rollback considerations.

## Validate the staged runtime independently

Run [standalone adoption smoke tests](adoption-smoke.md) before writing a consumer adapter. These execute selected profiles in a clean temporary Godot project rather than relying on other lab files. Still run consumer-specific tests.

Player-facing scene integration: [input, modal ownership, camera and visual playback](integration-presentation.md); [project-neutral scene regression](scene-regression.md).

For reusable inventory recipes, progression, contextual objectives, topology, asset requests, audio voice arbitration and debug inspection, use [content and runtime services integration](integration-content-services.md).

For procedural content generation, choose from the [procedural generation workflow and tool matrix](procedural-generation.md).

## Adopt individual modules, not entire profiles by default

Profiles are convenience starting points, not required frameworks. For a single tool, pass its entry file to the existing bundle planner and inspect the exact transitive file list. Pure kernels accept explicit data and RNG where appropriate; native helpers do not depend on a global scene, autoload, central controller or asset catalog. Shared primitive entry points `lib/random.mjs`, `lib/state-fingerprint.mjs` and `lib/checkpoint-format.mjs` avoid pulling the full simulation runner into new leaf tools. Existing imports from simulation/checkpoint remain compatible. Use separate adapters for perception, proposal, transaction, rendering and persistence; never infer successful execution from a proposal. Modularity tests pin exact dependency closures for selected leaf tools, and stage a minimal bundle to exercise actual imports. Dynamic dependencies still require explicit review.

### Examples of single-purpose adoption

    node bin/tool-bundle.mjs . - godot-lab/runtime/social_memory.gd
    node bin/tool-bundle.mjs . - lib/claim-verification.mjs
    node bin/tool-bundle.mjs . - lib/population-process.mjs
    node bin/tool-bundle.mjs . - lib/depression-fill.mjs lib/flow-accumulation.mjs
    node bin/tool-bundle.mjs . - godot-lab/runtime/flow_accumulation.gd

Each listed leaf has no local imports. Claim verification emits an explicit receipt, which an optional adapter can pass to trust memory; social memory does not need the tracker. Terrain stages exchange plain height/receiver/flow arrays; no common terrain manager is required. Tests assert exact local dependency closures and run selected portable leaves from separate verified one-file packs. Use the native profile smoke for engine fixtures, and maintain caller-owned rule and lifecycle decisions.

## Workshop adoption

For native graph, heightfield, property, inventory-slot and virtual-list controls, begin with [workshop-authoring](workshop-adoption-recovery.md), or select just the required runtime script. Asset generation and validation, terrain-aware locomotion, combat policy search, campaign auditing and original audio are portable tools; do not import all of them into a game merely to use one capability. The workshop guide identifies minimal roots and consumer acceptance checks.

For evolving terrain and living ecosystems, start with [living-landscape](living-landscape.md). Use only the processes the game needs, compose local authoritative stocks and explicit transfers, keep rendering and simulation residency independent, and do not make a gameplay agent omniscient. The local-ecology reference profile now includes the terrain/ecosystem composition, region storage and background feature generation; native aggregate ecosystem parity is not claimed.
