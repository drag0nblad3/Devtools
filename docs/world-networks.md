# Regional networks and settlement tools

These modules are optional and game-agnostic. The existing infrastructure-network guide
describes terrain routes, graph selection and physical centerline segments. This extension
adds independent stages, not a required world generator.

| Module | Input/output and contract |
|---|---|
| spatial-candidates.mjs | spatialCandidatePairs(points, options): 2D/3D points to undirected neighbor pairs with optional geometric connectivity repair. Hard distance cap and comparison budget. |
| corridor-growth.mjs | growCorridors(options): explicit ordered site-pair projects and existing paths to accepted routes, reused and new edge counts, discounted project cost and unique new construction cost. |
| network-demand.mjs | assignNetworkDemand(options): directed/undirected capacity graph and ordered integer demands to delivered/unmet quantities and edge loads. |
| settlement-growth.mjs | growSettlement(options): seeded raster frontier, suitability, land costs and optional road distance to connected expansion cells and occupied mask. |
| stream-network.mjs | streamNetwork(options): receiver DAG and explicit flow to directed reaches, confluences and Strahler order. |
| crossing-candidates.mjs | crossingCandidates(options): binary blocked and optional landing rasters to straight axial crossing spans with landing grades. |
| route-ribbon.mjs | buildRouteRibbon(options): open 3D polyline and widths to indexed top surface, UVs and horizontal length. |

## Details and limitations

- Candidate pairs are exact geometric nearest-neighbor lists, deduplicated, with an optional
  complete Euclidean Prim forest used to repair components. Comparison and storage budgets
  are explicit; time is quadratic, not a spatial index. Geometry connectivity does not
  guarantee terrain connectivity. Pass candidate pairs as [a,b] into terrainNetworkCandidates.
- Terrain routing accepts optional symmetric edgeFactors Map keyed by canonical "low:high"
  adjacent cell IDs. Factors multiply base cost; default behavior unchanged. Corridor growth
  routes each project against the current built edge set, applying reuseFactor (positive,
  <= 1) only to reused edges, not nearby cells. Existing paths must obey the same terrain
  constraints. Project budget includes discounted reuse; newConstructionCost excludes
  existing edges and counts new ones once. Explicit project order matters; rejected
  projects do not alter network. No globally optimal joint route design.
- Demand assignment uses deterministic ordered, splittable integer batches. An undirected
  edge shares capacity across both directions; directed edges are one-way. Congestion adds
  a multiplier proportional to current load/capacity, not an actual traffic simulator.
  Greedy order can starve later requests. No maximum multicommodity-flow guarantee;
  separate served/unmet counts and budget status are authoritative.
- Settlement growth adds four-connected cells adjacent to at least one supplied seed or
  accepted cell. Seeds are pre-owned and free; multiple seeds can yield separate components.
  Priority = land cost - suitability + roadWeight * roadDistance. Distance units and
  weights are consumer-owned. No zoning, building plots, residents or economy are implied.
- Stream reaches contain each active receiver edge once, with threshold applied to source
  flow. Input must be acyclic; downstream loss can terminate a reach. Strahler order is
  computed on the active graph; inactive edges have order zero. No channel erosion,
  water surface, river width or flood simulation.
- Crossing candidates scan maximal contiguous blocked runs horizontally/vertically.
  maxSpan counts blocked cells; span includes the landing-to-landing distance. Landing
  grade is absolute endpoint rise/span. No deck clearance, geology, navigation legality
  or bridge/tunnel mesh. A consumer can promote a chosen span to a graph edge or mark
  selected raster cells traversable; validate physical realization separately.
- Route ribbon requires open polyline points [x,y,z] with nonzero horizontal segments.
  Width is positive scalar or per-point array; miter joins reject reversals, excessive
  miter ratios and locally folded triangles. UV uses normalized lateral coordinate and
  horizontal longitudinal distance / uvScale. No junction patches, global
  self-intersection test, terrain draping, side walls, closed volume or physics.
  Output follows conventional outward +Y winding; convert to engine conventions
  and verify actual native collision separately.

## Composition

1. Generate elevation, drainage and candidate river reaches.
2. Define land costs/blocked cells and explicit crossing candidates.
3. Supply settlement sites; choose candidate pairs, route them and select a backbone.
4. Build ordered corridors with reuse pricing; extract unique physical network segments.
5. Compute distance to road cells; grow settlement footprints and inspect boundaries.
6. Apply demand to the authoritative graph; use the reported unmet demand and loads
   as inputs for a consumer's next expansion policy.
7. Realize selected open centerlines as ribbons; handle junction surfaces, crossings,
   terrain conformity and navigation in separate adapters.

Tests: node --test tests/world-networks.test.mjs. Includes 50 radius connectivity
oracles, cost/capacity/grade/budget fixtures, river reach invariants and a composed
24x16 world with one selected crossing, four sites, settlement growth, demand and ribbons.
No native port, actual game integration, measured device performance, or visual quality claim.
