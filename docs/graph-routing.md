# Layered graph and exact portal navigation

Graph nodes have 3D positions and integer region IDs. Edges are directed, positive-cost connections supplied by the consumer; overlapping floors are not implicitly joined. Stairs, ramps, ladders, elevators, jumps, hexes or abstract actions can all be represented by explicit links. Parallel edges retain distinct IDs. The graph does not derive collision, movement permissions or costs from meshes. Graph A* scales its Euclidean heuristic by the minimum cost/distance over all links, including cheap long-distance links, so weight=1 is admissible; weight=0 is Dijkstra.

PortalRouter owns a copied immutable graph and computes intra-region distances on demand. Every outgoing cross-region edge is preserved and all locally reachable exits are connected by their actual shortest path cost. The goal is reachable directly from any source in its region, but search can also leave and reenter that region. Dijkstra over this exact abstraction reconstructs original edge IDs. Bounded LRU stores sparse local distance/predecessor maps. This is exact for fixed positive edge costs, not a geometric approximation. Rebuild the router whenever links or costs change; keep the result revision and check live legality. Region boundaries with many exits can make this slower than ordinary A*. The portal implementation has no per-query expansion cap or native Godot adapter yet; use direct sliced routing for bounded real-time work.

    node --test tests/graph-route.test.mjs
    node bin/portal-bench.mjs

Benchmark counts both high-level portal expansions and local graph expansions, including cold-cache work; the synthetic narrow-portal layout is favorable, not representative of every map.
