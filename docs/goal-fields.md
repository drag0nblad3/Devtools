# Native shared-goal navigation

goal_field.gd builds reverse adjacency for a validated immutable-by-contract graph_snapshot and runs multi-source Dijkstra in work slices. Each settled source has an exact route to its cheapest reachable goal, including asymmetric edge costs and one-way traversal. Unsettled sources report pending until the field completes; no-path is only established after exhaustion. The returned route uses original edge IDs and revision. Reuse fields only for the same snapshot and goal set. Replace on relevant world changes and validate movement before commitment.

A field uses O(nodes+edges) reverse adjacency and O(nodes) distance/settled/next-hop arrays plus heap. Construct it only when many agents have common goals. Field construction is synchronous and counts are heap pops, not individual edge relaxations; a dense node can exceed a desired time slice. It is not yet a worker job or general native portal cache. Tied routes can differ from forward A* while retaining exact cost. The fixture compares 64 distinct starts with native A*, asymmetric weights, multiple goals and an isolated vertex.

    godot --headless --path godot-lab -s check_goal_field.gd
