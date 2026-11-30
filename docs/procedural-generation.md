# Procedural generation toolkit

## Choose the generation model

| Need | Tool | Guarantee / limitation |
|---|---|---|
| Independent content variants and stable IDs | generation-seeds | Typed path streams, versioned identity; no global RNG |
| Compatible traits, rosters, equipment, role assignment | constraint-content | Exact finite-domain search within budgets; no uniform solution distribution |
| Fixed numeric stat or resource budgets | budget-allocation | Exact integer sum, weighted completion counts; bounded DP |
| Modular 3D assemblies | modular-attachments | Explicit typed socket alignment, cost and conservative overlap checks |
| Hierarchical assets, encounters, creatures, structured records | content-grammar | Bounded weighted rules and independently addressed child slots |
| Correlated dimensions, data recipes, mesh variations | parametric-content | Typed named distributions and affine dependencies, no executable expressions |
| Modular adjacency tiles | socket-tiles | Rotation, sockets, pins, holes, quotas; connectivity separate |
| Recombine local example patterns | pattern-synthesis | Every overlapping window belongs to learned catalog; global structure separate |
| Organic caves or regions | organic-layout | Cellular automata, explicit island policies; no clearance guarantee |
| Stacked room networks | layered-layout | Independent layer audits and explicit connector reachability; physical openings separate |
| Connected room layouts | scenario-topology + room-realization | Explicit graph, varied rectangles, corridors, clearance/crossing audit |
| Large continuous environmental channels | procedural-fields | Seam-free coordinate samples and region classification; not physical climate |
| Place objects or groups | content-placement | Exact circular overlap tests, zones, budgets and quota shortfall; greedy |
| Physical floor/wall geometry | occupancy-regions + native occupancy_geometry | Exact occupancy partition and collision boxes; not finished art |
| Prove route or puzzle feasibility under a model | state-reachability | Bounded exact finite-state witness; budget means unknown |
| Generate multiple candidates and curate diversity | content-portfolio | Validation, deduplication and best per feature bin, not automatic balance |
| Compose and export independent stages | generation-pipeline | Stage dependency validation, provenance and output cap; no automatic publication |

## Content authoring workflow

1. Define stable IDs, consumer-specific schemas, constraints and feature metrics. Keep rules, weights, resource values and genre semantics in the consumer.
2. Separate random streams by stage, region, asset, named child or parameter. Record generator versions and original configuration.
3. Generate a feasible candidate using the appropriate constraint/grammar/budget/geometry tools. Distinguish an exhausted budget from proven impossibility. Avoid infinite retries.
4. Validate content with the existing registry and rule invariants. For maps, validate the abstract graph, realized geometry, footprint clearance and rule-dependent solvability separately.
5. Generate a bounded portfolio, reject invalid and duplicate results, inspect feature coverage and select manually. Evaluate actual gameplay using existing regression/AI tools. A score is only as meaningful as its consumer definition.
6. Export trusted JSON, retain seed/version/hash, verify asset references and stage to a separate consumer workspace. Instantiate geometry/resources on the engine's main thread. Test real visuals, movement and device budgets separately.

    node bin/adopt.mjs plan . procedural-generation both ../SomeGame "$(git rev-parse HEAD)"
    node bin/adoption-smoke.mjs . procedural-generation
    node bin/procedural-example.mjs portfolio 17 /tmp/content-portfolio.json
    godot --headless --path godot-lab -s check_procedural_pack.gd -- /tmp/content-portfolio.json

Reference mode provides the portable offline authoring/generation libraries; example programs and CLI remain in the DevTools checkout because example paths are outside the bundle planner's runtime/library roots. Native mode includes topology and occupancy geometry. The cross-language example creates a curated portfolio, imports one chosen layout and compares exact rectangle partitions plus real native collision rays at room centers and wall regions. This is not a complete consumer importer or finished art. Node generators can run during development/build-time to avoid runtime stalls; use native pieces for selected runtime needs.

## Deeper planned work

- Scalable incremental/tiled constraint propagation with explicit frontier seams and comparative benchmarks.
- Multi-level layout generation, ramps, doors, elevations and physical traversal validation.
- Additional constructive geometry and modular building/creature assembly rules, procedural material/texture variation and visual review galleries.
- Procedural dependency/mission graphs, resource/ecology generation, richer semantic attribute correlations, narrative ingredients, and quality-diversity metrics based on actual game playtests.
- Designer inspection and controlled parameter/seed exploration; partial regeneration with dependency invalidation and cached validated results.
- Device and consumer-specific profiling only after explicit adoption approval.

No multiplayer, localization or accessibility-specific implementation. No generated proprietary content, game-specific rules or automatic game changes.

## Continuation additions

- Optional dirty propagation and bounded GenerationCache reduce repeated constraint work and stage regeneration. Preserve explicit versioning and compare against the full solver; measured counts in constraint-content.md.
- Layered layout and ramp geometry are complementary: reserve explicit connections, realize a slope-limited deck only with chosen endpoints, cut actual openings and verify headroom/landing/traversal before claiming a complete multilevel layout.
- Modular attachments plan typed socket alignment and conservative overlap/cost checks; native modular_realization builds parent-local pivots from a validated manifest. Add actual assets and consumer-specific animation/physics separately.

For an end-to-end non-spatial/semantic example, see [semantic ecology authoring fixture](semantic-ecology-example.md): environment fields, stock allocation, individual parameters, ties, conserved resource transfer, private observation projections and objective dependencies.

## Semantic, ecological and visual authoring extensions

- [Semantic networks](semantic-network.md) and [objective networks](objective-network.md) build constrained relationship graphs and sufficient dependency DAGs. [Capacity matching](capacity-matching.md) handles interchangeable integer supply/demand exactly; [habitat allocation](habitat-allocation.md) initializes mixed-size populations/stocks greedily with explicit capacity/shortfall and optional indexed draws. Use the composed example for conservation and scoped knowledge.
- [Floor openings](floor-openings.md), [stairs and headroom checks](stair-geometry.md) and ramp geometry support explicit physical realization. They do not infer arbitrary multilevel traversal or structural safety.
- [Material families](material-family.md) and [content galleries](content-gallery.md) provide deterministic palette-linked synthetic maps and offline comparison of actual generated layouts and maps. Visual quality remains a designer decision.

Natural environment extensions are independent numeric modules: [drainage](drainage.md), [depression filling](depression-fill.md), [flow accumulation](flow-accumulation.md) and [thermal erosion](thermal-erosion.md). Compose through explicit elevation, receiver and quantity data only. Use outlet filling only when desired; it changes the surface, while strict drainage retains sinks. These are procedural proxies, not calibrated hydrodynamics.
