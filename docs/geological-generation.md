# Geological generation toolkit (first implementation)

Two independent generation paths produce compatible scalar field names: elevation,
continental, age, heat, strain, sediment, uplift, composition, orePotential.
These are abstract procedural channels; units and calibration are consumer-owned.
Neither backend is a validated Earth model.

## Choose a backend

| Tool | Contract |
|---|---|
| geology-noise.mjs | Stateless seeded, domain-warped fractal and ridged 3D value noise; sample(x,z,depth), or lattice({origin,width,height,spacing}). Shared integer lattice coordinates give exact overlapping samples. No per-chunk normalization. |
| tectonic-plates.mjs | Seed and move plate sites; rasterized nearest-site ownership and kinematic convergence/divergence/shear/subduction boundary fields. Bounded planar or X-wrapping cylindrical grids; Y reflects. |
| geological-evolution.mjs | Accumulate elevation/uplift, heat, strain and sediment from explicit boundary fields, with optional local spread and relaxation. |
| crust-transport.mjs | Optional discrete forward parcel remap, explicit collision losers, exported parcels, and fresh oceanic gaps. |
| geological-epochs.mjs | Measure shared field metrics and retain best bounded history snapshots using consumer-defined weighted target ranges. |

Noise is suitable for low-cost independent sampling and on-demand chunk detail.
Its hash is 32-bit and not cryptographic; the finite supported coordinate range
is explicit. Noise does not simulate history. Tectonics uses moving Voronoi sites,
not moving solid plate meshes; boundary stress uses adjacent cell direction and
relative translation/spin. It is a coarse kinematic proxy, with no mantle solver,
planetary sphere, actual plate fragmentation, coupled crust conservation or
geological time calibration. Crust transport is separately callable: integer
cell displacement can stall below half a cell, denser parcels lose collisions,
empty cells have owner -1, and source parcel counts are accounted for. The
caller must assign new owner IDs before another transport step. It is not
automatically coupled to plateFields or geologicalStep.

Epoch selection accepts pure step and measure callbacks, checks the initial
state and configured intervals, retains detached snapshots, and stops on a
weighted target or budget. Optional required:true criteria must also lie within their target ranges; snapshots with fewer missing required criteria rank first. Scores are not universal measures of interestingness.
The selector returns top epochs rather than a diversity archive; use existing
content-portfolio tooling for diversity across seeds or histories. At most
retain snapshots plus transient work are needed; caller budgets actual state
size and computation per step.

## Subsurface processes

| Tool | Contract |
|---|---|
| stratigraphic-column.mjs | Local bottom-to-top layers and age-ordered deposition, erosion, compaction, burial-triggered metamorphism and uplift; sample by elevation. |
| structural-geology.mjs | Inverse reference-coordinate displacement from sinusoidal folds and ordered planar faults, fracture influence and ellipsoidal intrusion rock/heat override. |
| fracture-growth.mjs | Seeded explicit 3D segments, bounded depth and segment count, local resistance and finite branch energy. |
| lithology-rules.mjs | Ordered classification of explicit numeric samples, with fallback and check budget. |
| mineral-formation.mjs | Stable site/rule IDs, rock/condition gates, probability, grade and volume. Independent keyed draws do not change when unrelated sites are added (unless budgets truncate). |
| mineral-veins.mjs | Allocate a finite mineral quantity by fracture length/affinity, radius and grade caps. Reports unallocated material. |
| placer-transport.mjs | Conservative mineral transport and fractional trapping on an acyclic receiver graph, separating retained and exported quantity. |
| karst-dissolution.mjs | Conservative soluble-stock removal, water carrying capacity and downstream dissolved load over an explicit acyclic flow graph. |

Columns are local; cross-column correlations, material hardness and rock chemistry
belong to the consumer. Structural field is an approximate inverse deformation,
not a stress or rock mechanics solver. Intrusions are ellipsoids, with last matching
intrusion winning rock type. Fractures do not merge, avoid crossing, simulate
stress redistribution or create actual void geometry. Vein segments are cylinders
in the allocation model; intersections may overlap and require a mesh/voxel union.
Deposit formation creates abstract quantities from rule inputs, not global mass
balance. Placer and dissolution are conservative transport *after* an explicit
source stock is supplied; callers must deduct source stock if coupled to mining or
erosion. Dissolution does not automatically carve caves or compute groundwater flow.

## Practical example

    node examples/geology-world.mjs noise 17 /tmp/noise.json
    node examples/geology-world.mjs tectonic 17 /tmp/tectonic.json
    node examples/geology-world.mjs hybrid 17 /tmp/hybrid.json
    node --test tests/geological-generation.test.mjs

The example supplies the same field schema to lithology, mineral formation, finite
drainage and placer transport. Hybrid mode adds noise detail to a selected epoch;
the example does not assert a target will always be attained. JSON outputs are
explicitly converted from typed arrays. Terrain generation stays separate from
physical excavation, gameplay, native rendering, and resource visibility.

## Next

- Spherical topology, material-aware moving plate parcels, explicit plate splitting,
  accretion and subduction arcs, persistent event history and crust mass budgets.
- Fault/strata-aware local 3D fields, seam-consistent feature indexing, finite
  geometry and cave/void realization, prospecting and depletion.
- Connect thermal erosion, sediment transport/deposition, hydrology and rock
  hardness; richer mineral deposit mechanisms and resource co-occurrence.
- Native packed implementations where runtime use merits them; test performance
  on actual consumers rather than claiming device-scale performance from offline kernels.

All thirteen modules are standalone portable JS leaves without dependencies.
The examples compose them explicitly; no native or consumer changes.

## Local solid realization and resource lifecycle

- `geological-solids.mjs`: surface plus capsule cavities, vein and intrusion material overrides. Negative distance is solid. Distance is a CSG proxy, not exact Euclidean distance to arbitrary terrain. Feature overlap chooses deepest material capsule with stable ID tie-break; no mesh generation.
- `geological-voxels.mjs`: bounded packed samples at global integer lattice coordinates. Material IDs are local to each chunk; compare catalog strings across chunks. Pure shared samplers guarantee overlap agreement.
- `resource-prospecting.mjs`: distance-attenuated noisy resource signals, without deposit identities. Caller controls observation IDs, radius and access; no persistent knowledge or false positives.
- `resource-depletion.mjs`: immutable stock update with ordered extraction receipts and partial fulfillment. Request IDs are unique within a batch, not across batches; caller persists receipts for replay protection.

These four tools have no imports. A consumer can use the feature index to select
nearby capsules, sample the same global field in adjoining chunks, and separately
maintain extraction state. Excavation geometry and stock are not automatically
synchronized; mesh realization remains a next step.
