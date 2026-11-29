# Coordinated AI and uncertain observations

assignTasks solves maximum total utility for a rectangular agent/task matrix using the Hungarian algorithm. Tasks are exclusive slots; duplicate a role with distinct IDs for capacity. null is forbidden; idle slots are always available. Input order breaks ties deterministically. Use scores from individual utility preferences, current knowledge, and route cost. This is not a joint action planner: resource conflicts beyond the task slots, changing legality, synchronization and execution belong to the consumer. Do not force globally optimal assignment if a game benefits from imperfect coordination.

BeliefMemory stores explicit last-known observations with timestamps, exponential confidence decay, age expiry and bounded oldest-observation eviction. It does not magically discover hidden entities or predict motion. Use independent memories where information should be private; share only according to game rules. A decayed confidence is a heuristic weight, not a calibrated probability.

threatField sums bounded-range, squared radial falloff at sample points, weighted by confidence. It is an inexpensive influence approximation, not LOS, hit probability or pathfinding. Consumers can filter observed threats and apply geometry-aware evaluations separately. A budget result contains only fully evaluated prefix points.

    node --test tests/coordination.test.mjs

The tests compare global assignment against an exhaustive oracle and verify legality, idling, memory isolation and threat budgets.
