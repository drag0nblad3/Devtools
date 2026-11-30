# Layered graph and exact portal navigation

Graph nodes have 3D positions and integer region IDs. Edges are directed, positive-cost connections supplied by the consumer; overlapping floors are not implicitly joined. Stairs, ramps, ladders, elevators, jumps, hexes or abstract actions can all be represented by explicit links. Parallel edges retain distinct IDs. The graph does not derive collision, movement permissions or costs from meshes. Graph A* scales its Euclidean heuristic by the minimum cost/distance over all links, including cheap long-distance links, so weight=1 is admissible; weight=0 is Dijkstra.

PortalRouter owns a copied immutable graph and computes intra-region distances on demand. Every outgoing cross-region edge is preserved and all locally reachable exits are connected by their actual shortest path cost. The goal is reachable directly from any source in its region, but search can also leave and reenter that region. Dijkstra over this exact abstraction reconstructs original edge IDs. Bounded LRU stores sparse local distance/predecessor maps. This is exact for fixed positive edge costs, not a geometric approximation. For fixed topology, use updateCosts(changes, revision) for positive edge-cost edits; rebuild for added/removed links, blocked edges or changed regions. Keep the result revision and check live legality. Region boundaries with many exits can make this slower than ordinary A*. The portal implementation has no per-query expansion cap or native Godot adapter yet; use direct sliced routing for bounded real-time work.

    node --test tests/graph-route.test.mjs
    node bin/portal-bench.mjs

Benchmark counts both high-level portal expansions and local graph expansions, including cold-cache work; the synthetic narrow-portal layout is favorable, not representative of every map.

Dynamic cost updates validate the entire batch before mutation, invalidate only cached local trees in regions with changed internal edges, and preserve all local trees for cross-region cost edits. Each query recomputes the high-level shortest path using current costs, so decreases as well as increases remain exact. The private Graph heuristic scale is not updated, because PortalRouter never uses it; do not expose the mutated graph for A*. This is not a topology repair algorithm, and the cache invalidation scans existing cached entries. Test covers 500 routes across 100 cost changes against direct Dijkstra, plus unrelated-region cache retention and atomic rejection.

    node --test tests/dynamic-portal.test.mjs
