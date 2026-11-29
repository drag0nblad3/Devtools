# Native structural and coordinated simulation

runtime/support_cascade.gd mirrors the portable directed support model with packed arrays and integer component/edge IDs. The stable output uses byte masks for destroyed/broken/supported and packed load/force arrays. Unsupported components and overloaded links are marked simultaneously per round. Invalid cycles or nonfinite input return invalid. Consumers own collision updates, physics body creation, debris, navigation revision changes and destruction effects. Budget means incomplete; do not commit partial collapse as a stable structure without a consumer policy. Not real-world engineering.

runtime/group_assignment.gd solves the same unique-task/idle assignment as the portable Hungarian tool, using row-major scores and a separate legal mask. Output task indices are -1 for idle. Caller controls individual scores, task capacity slots and world-state validity. For real-time work, cap the number of candidate tasks before matrix construction; the solver is synchronous and worst-case cubic for square assignments. The headless fixture compares small random assignments with exhaustive search and checks structural redundancy and collapse.

    godot --headless --path godot-lab -s check_advanced_sim.gd
