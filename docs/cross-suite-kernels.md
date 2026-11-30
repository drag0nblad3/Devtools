# Cross-suite independent kernels

These tools are standalone reference modules without imports, shared runtime, or
game-specific rules. Use the smallest root that solves a consumer problem. No
engine integration, device timing claim, or automatic authoritative state mutation.

| Module | Responsibility |
|---|---|
| voxel-surface.mjs | Block surface from integer global material samples; material 0 is air. Outward indexed triangles, per-face material IDs, no hidden internal solid faces. |
| groundwater-exchange.mjs | Simultaneous head-driven water transfer over explicit undirected conductance links. |
| trophic-transfer.mjs | Competing consumers draw from opening biomass, with explicit assimilation and waste. |
| dirty-chunks.mjs | Deduplicated dirty chunk addresses from changed inclusive cell AABBs and halo. |
| information-value.mjs | Expected subjective value of observations before choosing an action. |
| swept-box.mjs | Exact continuous collision time for two translating axis-aligned boxes over normalized time. |
| production-tick.mjs | Ordered integer production using opening stock; outputs available after the tick. |
| interior-partition.mjs | Seeded rectangular interior partition and connected shared-wall door graph. |
| visibility-bounds.mjs | Conservative per-plane AABB frustum classification with explicit pending work. |
| revision-cache.mjs | Weighted LRU with exact revision matching and explicit eviction receipts. |

## Geometry and incremental regeneration

Voxel surface consumes a pure global sampler of integer cell coordinates. Supply
the same sampler to adjacent chunks so ghost cells suppress false seam faces.
Mesh coordinates are cell units, not world units; apply scale explicitly. This
is block geometry, not marching cubes, greedy face merging, UV generation or
material interface rendering. Face budget counts quads; failure returns no mesh.
For excavation, update consumer-owned material state, calculate changed inclusive
bounds, call dirtyChunks with halo at least one cell, rebuild affected chunks
against the same revision, and reject stale worker completions. A dirty-chunk
budget failure returns no partial result: retry with a larger budget or split
changes. No automatic geometry/inventory synchronization.

Swept boxes uses linear relative translation, closed AABBs and normalized time
[0,1]. Initial overlap or touching returns time zero without a contact normal.
No rotation, rounded shapes or impulse response. Visibility uses positive
half-spaces (normal dot point + offset >= 0). Visible means not rejected by a
single plane; it can include false positives. Pending objects must be treated
conservatively by rendering callers. No occlusion culling.

## Simulation and agents

Groundwater head = base + water/storage. Proposed transfers are scaled by total
available outgoing stock; mass is conserved within floating tolerance. Explicit
large time steps may overshoot equilibrium, so use calibrated small steps or a
consumer solver. No groundwater pressure equilibrium or porous continuum.
Trophic transfer distributes overrequested prey stock proportionally, records
assimilation and waste, and prevents same-tick reuse of incoming biomass. No
birth, movement, disease, species-specific ecology or energy conversion model.

Information ranking uses subjective normalized hypothesis priors and a finite
outcome model. Gross value is expected best utility after observing minus best
utility without observing; net subtracts explicit cost. A consumer supplies
only information the individual agent has learned or assumes. No hidden world
truth or automatic observation. The computation budget counts action-hypothesis
utility terms, not input validation.

Production consumes integer material quantities from opening inventory, in
caller order. Outputs are credited after all recipes, avoiding accidental
same-tick chains. Missing inputs are zero. Recipes require an explicit source
input; quantities are not physical mass unless the recipe catalog guarantees
that. No workforce, travel delay, price formation or implicit resource creation.

## Interiors and caching

Interior partitions recursively split the largest feasible rectangle. Final
leaves have exact area coverage and minimum dimensions; each historical split
creates a shared-wall door between final leaves. The graph is connected but
does not guarantee furniture clearance, a corridor hierarchy, exterior access,
room type constraints or engine traversal. Explicitly add exterior doors and
audit realized geometry.

RevisionCache uses caller-assigned weight units and string revision IDs. Get
requires exact revision, refreshes recency on hit, and leaves stale entries until
replaced or invalidated. Put returns displaced entries including replacement;
consumer owns resource disposal and shared ownership. A value is returned by
reference; mutation policy belongs to the consumer. No background work or clock.

## Native voxel realization

`godot-lab/runtime/voxel_realization.gd` consumes the portable voxel mesh
dictionary, validates triangles, groups faces by integer material ID, flips
winding for Godot, and creates flat normals. Palette is an optional dictionary
of material ID to Material. Static concave collision is opt-in; the caller
owns main-thread attachment, transforms and revision publication. Empty meshes
return an empty detached Node3D. No greedy meshing, UVs or convex body physics.
A cross-language fixture generates two adjacent material cells and checks
surface count and actual downward collision raycasts in Godot CI.

## Validation

Run `node --test tests/cross-suite-kernels.test.mjs`. The suite covers every
binary 2x2x2 volume (256), outward winding, chunk seams, 100 seeded interior
partitions, 100 AABB corner-oracle comparisons, mass/stock accounting, information
value and cache revisions. The composed fixture connects geological solids,
chunk meshing and excavation invalidation. Native realization and actual
consumer performance still require separate tests.
