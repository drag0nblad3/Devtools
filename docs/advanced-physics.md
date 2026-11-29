# Structural, constraint and broadphase simulation

structure.mjs is a deterministic directed acyclic support model: distribute each component's mass plus received load to surviving supports by positive share weights, break overloaded links simultaneously, recompute foundation reachability, and mark unsupported components falling. Anchors are fixed supports. Capacities are in the same load units as mass (use a constant gravity factor if needed). It does not solve bending, torque, lateral stability, stress tensors or dynamic impacts. Never use for real-world engineering. Budget status is not stable. Games decide what to do with fallen parts, e.g. spawn Godot rigid bodies and invalidate navigation.

particle-constraints.mjs is a small XPBD distance-constraint solver for point particles with inverse masses, compliance, gravity, floor and bounded iterations. Fixed particles are anchors. State is copied; velocities reconstructed after projection. This approximates ropes, chains and soft props; no self-collision, bending constraint, angular joints, volumetric elasticity, continuous floor collision or physical contact restitution. Use fixed substeps; test convergence and choose compliance/iterations for the intended scale. A large residual means constraints are not satisfied.

broadphase.mjs emits possible 3D AABB overlaps using sweep-and-prune, with explicit candidate and pair limits. Swept AABBs conservatively include linear translation; narrow phase must resolve actual geometry and time of impact. Partial budget output is not a complete collision set. Worst-case cost is quadratic for dense overlapping X intervals. This is an offline/portable reference, not a replacement for Godot physics.

    node --test tests/advanced-physics.test.mjs
