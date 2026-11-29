# Pooled transient effects and spring motion

runtime/effect_pool.gd is a fixed-capacity visual-only burst system. Set up once, then call burst with local coordinates, deterministic seed, color, speed, lifetime, particle size and gravity. Call advance(dt) from the owning update loop. Particles follow analytic ballistic positions independent of frame subdivision; expired entries are removed and visible instances packed into one MultiMesh. Capacity overflow increments dropped rather than allocating a new rendering node. Uses opaque shrinking colored geometry; no transparency sorting, collisions, ribbons, GPU simulation or audio callbacks. The pool is not allocation-free (particle dictionaries are allocated at spawn). It maintains a conservative AABB for active instances. For distant simultaneous effects, separate spatial pools may cull better.

runtime/spring_motion.gd supplies exact critically damped scalar/vector integration for a constant target per step. Useful for camera follow, recoil recovery, UI and secondary motion. No gameplay or physics authority. Avoid using visual interpolation to change authoritative positions.

Headless fixture checks deterministic trajectories, capacity, expiry, reset and timestep parity. The real-renderer gallery saves pooled_effects.png. This is a visual smoke test, not an Android benchmark.
