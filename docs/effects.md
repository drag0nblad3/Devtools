# Pooled transient effects and spring motion

runtime/effect_pool.gd is a fixed-capacity visual-only burst system. Set up once, then call burst with local coordinates, deterministic seed, color, speed, lifetime, particle size and gravity. Call advance(dt) from the owning update loop. Particles follow analytic ballistic positions independent of frame subdivision; expired entries are removed and visible instances packed into one MultiMesh. Capacity overflow increments dropped rather than allocating a new rendering node. Uses opaque shrinking colored geometry; no transparency sorting, collisions, ribbons, GPU simulation or audio callbacks. The pool is not allocation-free (particle dictionaries are allocated at spawn). It maintains a conservative AABB for active instances. For distant simultaneous effects, separate spatial pools may cull better.

runtime/spring_motion.gd supplies exact critically damped scalar/vector integration for a constant target per step. Useful for camera follow, recoil recovery, UI and secondary motion. No gameplay or physics authority. Avoid using visual interpolation to change authoritative positions.

Headless fixture checks deterministic trajectories, capacity, expiry, reset and timestep parity. The real-renderer gallery saves pooled_effects.png. This is a visual smoke test, not an Android benchmark.

Directional emission: burst accepts optional axis and cone half-angle (radians, 0..PI) after gravity. Default Vector3.UP and PI retain spherical emission and original seeded distribution; zero cone emits along the normalized axis. The existing fixed MultiMesh pool, expiry, AABB and analytic trajectory remain authoritative for visual particles. The native fixture tests cone bounds against actual pool snapshots. No collision, GPU particle system or measured rendering speed added.

## Native trails and projected decals

visual_trail.gd is a bounded explicit-sample ribbon MeshInstance3D. Configure capacity/lifetime/minimum sample spacing; append local samples and refresh with local view axis, width and tint. Old samples expire; vertex alpha and width taper with age. Default material is unshaded, alpha-blended, double sided and uses vertex colors. Mesh rebuilt explicitly; use caller budget/rate limiting. projected_decal_pool.gd pools actual Decal nodes on Mobile or Forward+; stamp using confirmed local surface point/normal, texture, size, tint, priority, lifetime and receiver cull mask. Lower priority stamps may be rejected or evicted; textures released on expiry. Compatibility renderer requires a separate consumer fallback such as the portable surface-decal quad. Engine headless fixture validates geometry/lifecycle, not real rendered output.

## Feedback shaders and floating UI

material_feedback.gd is an opt-in unlit replacement shader with independent per-object uniforms for flash, dissolve and rim. outline_material.gd is an inverted-hull material for duplicate closed meshes, thickness in local units. floating_feedback.gd reuses bounded billboard Label3D nodes with analytic rise/fade, priority and expiry. status_indicator.gd draws segmented current/preview status, compatible with caller-driven visual_transition. See production-utilities.md for limits and real-renderer fixture. Do not replace authoritative damage, visibility or movement with shader parameters.
