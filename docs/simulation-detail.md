# Optional simulation levels of detail

SimulationDetail and native runtime/simulation_detail.gd select workload tiers from nearest explicit observer distance, enter/exit hysteresis, critical overrides and deterministic ID-staggered intervals. Promotions wake immediately; same-tick duplicate updates cannot schedule duplicate work. Native hash phases need not match JS. Consumers must pass monotonic ticks, remove destroyed IDs and supply only relevant observer positions. Each update classifies one entity; full-population classification still costs work. Use a spatial index, cached classifications or a staggered reevaluation cadence when justified.

This controls OPTIONAL processing (presentation, speculative planning, expensive refreshes). It is not permission to skip collisions, resource transfers, mandatory survival rules, time integration or other authoritative simulation work. If fidelity affects behavior, expose it as a deliberate model setting and validate results across tiers; distance to the camera is not an agent's knowledge. Critical work must be defined by the consumer, not inferred from hidden information in a policy. A native 1,200-entity fixture validates exactly 1,200 optional refreshes over 12 ticks compared with 14,400 every-tick refreshes; classification and dispatch overhead remain, and no frame-time claim is made.

    node --test tests/simulation-detail.test.mjs
    godot --headless --path godot-lab -s check_simulation_detail.gd
