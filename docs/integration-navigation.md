# Tactical navigation and movement integration

Choose weighted grid_route.gd for a single planar discretized movement graph. For overlapping floors, ramps, stairs, jumps or other explicit transitions, use graph_snapshot.gd and graph_route.gd. Geometry overlap is not connectivity. See [native graph](native-graph.md), [shared graph](shared-graph.md), [traversal](traversal-probe.md), [background routing](background-jobs.md).

A simple sliced grid query:

    const Route = preload("res://runtime/grid_route.gd")
    var costs := PackedFloat64Array([1,1,1,0,1,1,1,1,1])
    var query := Route.new(3,3,costs,0,8,false)
    # Per scheduled update, not a blocking loop in _process:
    query.step(32)
    var result: Dictionary = query.result()

Grid IDs are x + width*y; zero cost is blocked; diagonal rules forbid corner cutting. Use cost units consistent with movement allowance and actual traversal. Store the consumer revision alongside each query. On found, validate path against current legality; pending/budget are incomplete, not unreachable. Rebuild on geometry or topology changes.

Use shared immutable graph snapshots for repeated searches; goal fields when many queries share goals. Portable JS PortalRouter offers exact regional cache invalidation for cost-only changes, not a native Godot portal router. Do not replace an existing specialized movement planner without parity tests. Use traversal_probe and actual collision geometry to verify footprint clearance, ramps and steps.

For background routing, submit a copied grid/graph snapshot, record job ID/revision, poll drain on the main thread, discard stale results and call shutdown at teardown. Speculate on future actions only with permitted knowledge. When tactical facts change, invalidate/replan; never apply an old route merely because it was computed early.

Acceptance: compare direct exact cost oracle, multi-floor connectivity, blocked corners, narrow clearance, movement limits, dynamic obstacles, cancellation, stale revision rejection and budget exhaustion. Profile before pruning; measure quality loss of approximate planning explicitly. See check_worker.gd, check_goal_field.gd and check_traversal.gd.
