# Bounded local sphere contact resolution

The portable solveContacts function resolves overlaps of sphere proxies in 3D using inverse-mass-weighted positional corrections and a fresh sweep-and-prune candidate pass per iteration. Static proxies have zero inverse mass. IDs give deterministic pair ordering and a fixed fallback axis for exact coincidence. A final scan reports residual penetration; the status distinguishes clear, iteration limit, entirely immovable contacts, and incomplete budget (unknown residual). A budget-exhausted candidate pass is not applied. The solver never mutates caller positions.

Use modest timesteps, explicit world boundary constraints, and physical validation. This is not continuous collision, a friction or restitution model, a packing optimizer, a rigid-body engine, or a navigation decision. Multiple simultaneous contacts use averaged Jacobi corrections, so momentum and center of mass are not generally conserved in dense clusters. Recompute after other positional constraints; do not infer exact feasibility from a limit result. Budget bounds candidate checks and pair storage across scans; not all sorting/filtering cost. Use Godot's physics server for authoritative rigid bodies.

    node --test tests/local-contacts.test.mjs

The independent 300-agent workload in examples/emergent-workload.mjs exercises clock cadence, local signal delivery, private fact planning, and diffusion. It verifies repeatability and decision caps, not biological realism or Android performance.
