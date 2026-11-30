# Native memory behavior trees

runtime/behavior_tree.gd mirrors the portable iterative memory-tree semantics: validated rooted tree, ordered sequence/selector nodes, boolean conditions and externally acknowledged action proposals. Each advance is bounded by traversal/result propagation units; callbacks themselves must be bounded. Failed actions allow selector fallback. Reconfiguration/reset cannot discard an outstanding receipt; cancel it explicitly. Tokens increase across resets and reconfiguration. Native headless check covers a 5,000-node deep tree, action fallback and stale receipts.

Memory trees do not automatically recheck earlier conditions while an action is pending. The consumer controls interrupts, legal execution, policy inputs and action effects. Conditions must not expose hidden world state. No serialization or automatic parallel behavior nodes.

    godot --headless --path godot-lab -s check_behavior_tree.gd
