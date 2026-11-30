# Procedural infrastructure networks

Use the three modules independently or compose them for roads, paths, canals, rail corridors, tunnels, pipes or utilities. They produce abstract graphs and cell centerlines, not finished meshes or physical construction. All inputs and ownership are explicit; no global state or mandatory framework.

## 1. Terrain candidates

`terrainNetworkCandidates({width,height,costs,sites,pairs,elevations,cellSize,maxGrade,gradePenalty,diagonal,maxExpansions,maxPathCells})` in `lib/terrain-network.mjs`.

Cells use row-major IDs. Positive costs are per unit distance; zero is impassable. Sites are distinct traversable cell IDs; pairs reference indices in sites. Supply all pairs for small networks or an explicit sparse candidate graph for large networks. In the latter case missing pairs are never inferred. Elevation and cell size must use the same units. Grade is absolute rise over horizontal distance; optional hard maximum and multiplicative penalty. Diagonals cannot cut blocked orthogonal corners. Each source uses one multi-target exact Dijkstra search with symmetric mean endpoint cost times distance and grade penalty.

Returns edges with a,b,buildCost,travelCost,path; unreachable pairs, pending count, expansion and output work counters. Budget exhaustion is not proof of unreachability. The two costs initially match; consumers can supply different travel cost or add crossing, policy and material costs when selecting a network. To model a bridge, mark a permitted crossing traversable with appropriate cost; no bridge placement or hydrology changes are inferred. Grade checks are cell-center samples, not continuous vehicle clearance or engineering design.

## 2. Network selection

`selectNetwork({nodeCount,edges,budget,maxShortcuts,minStretch,maxChecks,maxExpansions})` in `lib/network-backbone.mjs`.

Undirected unique candidate edges use zero-based node indices and positive build/travel costs. Kruskal constructs a minimum-cost spanning forest within the supplied budget. If a connected spanning tree is possible within this additive candidate model, the backbone connects all nodes. Otherwise it returns components and disconnected status. Optional extra edges are considered cheap-first when the current graph's shortest travel route is sufficiently longer than the direct candidate. Shortcuts are greedy, not globally optimized; bounded search may stop early. Results include original candidate index, kind, stretch at insertion and total cost. Shared physical segments are charged per logical edge, conservatively; the total is not a unique construction invoice. No capacity, one-way links or flow optimization.

## 3. Physical topology

`networkSegments({width,height,paths,terminals})` in `lib/network-segments.mjs` deduplicates shared undirected unit/diagonal cell edges, splits centerlines at terminals and non-degree-two junctions, and retains pure cycles. Isolated terminals remain visible. Opposing diagonals within a square are reported as geometric crossings, not silently connected. Resolve crossings as intersections, grade separation or rerouting before realization. Segment endpoints and cell sequences are ready for consumer geometry, but no width, banking, smooth curvature or junction surface is inferred.

## Example

    const candidates = terrainNetworkCandidates({width,height,costs,sites,pairs,elevations,maxGrade:0.2});
    const network = selectNetwork({nodeCount:sites.length,edges:candidates.edges,maxShortcuts:3,minStretch:1.8,budget:5000});
    const layout = networkSegments({width,height,paths:network.selected.map(e=>candidates.edges[e.index].path),terminals:sites});

Check candidate pending/unreachable status and network connectivity before publishing; verify physical widths, crossings, clearance and native navigation separately. The first two modules import the existing pathfinding Heap; the segment module is dependency-free. No automatic adoption profile; stage these explicit roots when needed.

Tests: `node --test tests/infrastructure-network.test.mjs`. Includes enumerated tree optimum, independent terrain relaxation, water crossing, grade and corner barriers, budgets, shared segments, cycles and crossing audits. No native Godot counterpart or device benchmark yet.

## Follow-up

Sparse candidate generation from nearest neighbors or triangulation with connectivity repair, hierarchy and demand-weighted links, incremental reuse-priced routing, bridge/tunnel candidates, right-of-way and curvature constraints, ribbon/junction mesh realization, and terrain-aware visual reviews are independent future extensions.
