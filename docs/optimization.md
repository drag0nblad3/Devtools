# Repeated queries and low-noise profiling

RouteService owns a copied grid, precomputes connected components once and keeps bounded LRU caches for complete routes and reverse flow fields. A disconnected query needs no A* search. Cache results are copied on return; budget exhaustion is never cached as unreachable. New world state, including changed costs, requires a new service/revision. The service does not observe a mutable game world. Cache hits are allowed even for a tiny search-expansion budget because they require no search expansions. A route still needs validation against live movement rules before commitment.

    node bin/repeat-route-bench.mjs

The reference is JS; the native Godot sliced solver is separate. Grid construction and connectivity cost O(cells), each search has grid-sized storage, and flow fields use O(cells) memory per cached goal set. Configure small capacities on memory-limited devices.

runtime/hotspot_probe.gd is a bounded opt-in GDScript aggregate profiler: begin/end around suspected expensive sections, or record a duration. It records lifetime calls/total/mean/max and recent sample percentiles; its recent p95 is not a lifetime percentile. At most 128 labels and capacity samples per label. Use one probe per thread, avoid hot-loop instrumentation overhead, and report periodically rather than logging each call. Compare operation counts and equivalent workloads before/after. Keep visual, AI, physics and loading timings separate.
