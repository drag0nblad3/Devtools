# Portable pathfinding reference

Grid uses positive destination-cell traversal cost; zero is impassable. Orthogonal or eight-neighbor movement, with diagonal corner cutting prohibited. The heap uses deterministic tie breaking. Weight=1 A* uses an admissible octile/Manhattan heuristic scaled by minimum walkable cost. Weight=0 is Dijkstra; weight>1 trades optimality for speed. Search.step(workBudget) counts heap pops (including stale entries) and preserves state for cooperative scheduling. maxExpansions caps non-stale expansions; a budget result is not a proof of no path. Treat each grid and allowed predicate as immutable for a search. No background thread or GPU work is implied.

coarseRoute builds a conservative **optimistic** block occupancy grid, routes at low resolution, then restricts exact fine A* to a block corridor. Fine paths obey all original costs and corner restrictions; coarse routes can cross disconnected cells and fail refinement. Default full-grid fallback makes an unbounded search complete, but successful corridor paths are not globally optimal. The total expansion budget includes coarse, refinement and fallback searches. Coarse construction still scans the full grid; for repeated queries cache immutable grids and consider connected-region portals as a future extension.

flowField uses multi-source reverse Dijkstra and correctly charges the forward destination cost; it returns distances and next hops for many agents sharing goals. Unreachable cells have infinity/-1. This is grid-only, not a navmesh, physics, elevation, hex, radius clearance or dynamic collision solver. Consumers must define passability and costs from their own rules.

    node --test tests/pathfinding.test.mjs
    node bin/pathbench.mjs

Benchmarks report expanded nodes, valid path cost versus Dijkstra, median time and route strategy on deterministic maps. Wall time is host-dependent. Use operation counts and quality/cost bounds, not speed alone. The JS implementation is an engine-independent reference and offline benchmark, not a drop-in Godot runtime yet.

## Corridor quality guard

Coarse movement now matches the fine grid's diagonal policy, eliminating an artificial L-shaped route in open eight-neighbor maps. Optional maxCostRatio >= 1 certifies a candidate against the admissible global heuristic lower bound. If the bound cannot certify it, exact A* runs with the remaining expansion budget; no uncertified path is returned. This guarantee is conservative: in weighted/obstacle maps the lower bound can be very loose, so guarded search can cost more than direct A*. Use exact A* by default; use unguarded corridors only when path quality is negotiable. Compare actual costs and expansions for representative workloads.
