# Independent spatial authoring kernels

Three dependency-free JavaScript modules operate on finite rectangular row-major cell grids.
Each accepts its own explicit input; use one, two or all three. No shared runtime, random state,
global registry, file I/O, engine dependencies or game-specific rules.

## Exact clearance

`squaredDistanceField(width,height,mask)` from `lib/distance-field.mjs` returns a Float64Array
of squared Euclidean distances in cell-center units to the nearest marked (1) cell.
No marks yields Infinity everywhere. The two one-dimensional lower-envelope passes use
linear time and two full numeric grids plus scratch proportional to the longer axis.
Compare squared radii directly; take the square root only when actual distance is needed.

Use for obstacle clearance, terrain buffers, biome blending, distance-driven placement and
candidate rejection. This is not path distance, line of sight, a signed distance to polygon
edges or a continuous collision test. It does not implicitly mark the exterior as blocked.
For footprint collision against whole occupied cells, use a conservative margin or exact
shape checks. Consumers own grid resolution, memory limits and world coordinate conversion.

## Cell boundary outlines

`traceCellBoundaries(width,height,mask)` from `lib/cell-boundaries.mjs` returns loops with
`vertices` (integer corner coordinates; closing vertex omitted), `signedArea` and `hole`.
Grid +y is down: exterior loops have positive area and holes negative area. Each exposed
unit edge occurs once, with marked cells on the right. The traversal pairs right turns first
at ambiguous diagonal contacts. Disconnected diagonal cells produce distinct loops.
Holes are not assigned to an owning exterior, and complex corner contacts may repeat a
vertex; do not feed the output directly to a simple-polygon triangulator without validation.
No smoothing, polygon simplification, meshing or collision objects are created.

Use to inspect caves, room masks, islands, territory outlines or wall-edge candidates.
The sum of signed areas equals marked cell count; total loop vertex count equals exposed
unit perimeter. Work and memory are linear in grid area and exposed edges.

## Categorical region analysis

`labelGridRegions(width,height,values)` from `lib/grid-regions.mjs` accepts safe integer
category values, including zero and negatives. It returns `labels` (Int32Array),
`regions` (id, category, size, inclusive min/max cell bounds, perimeter), and `borders`
(a, b, length in shared unit edges). Regions are maximal four-connected same-category
components. IDs follow row-major discovery; border pairs appear once with a < b.
The outside contributes to region perimeter but is not a region or border pair.
Labels are not durable entity IDs across edits; do not persist them as identity without
consumer reconciliation. Diagonal adjacency does not count. Work is linear in cell count
with hash-map aggregation of shared region borders.

Use to find isolated terrain pockets, identify biome patches, build region adjacency graphs
or validate procedural layout connectivity. A border is geometric adjacency, not proof of
traversability or an authorized relationship.

## Optional composition

1. Generate or import a categorical raster using any existing procedural pipeline.
2. Label regions to check minimum area and shared border constraints.
3. Build a binary obstacle mask from the consumer's rules; compute clearance for placement.
4. Trace the selected region or mask for outlines and subsequent geometry authoring.
5. Apply actual gameplay collision, connectivity and scene checks independently.

The modules never mutate the input. Each is independently adoptable as one file.
Tests: `node --test tests/spatial-authoring.test.mjs`. Includes exact brute-force distances,
large analytic distance fixture, exhaustive 3x3 area/perimeter/connectivity cases, input
validation and optional composition. No Godot native port, chunk boundary stitching,
incremental dirty updates or device timing evidence in this batch.
