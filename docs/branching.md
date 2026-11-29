# Seeded branching geometry and repeat UVs

    node bin/branching.mjs examples/branching.json godot-lab/branches

Generates recursively branching tapered swept meshes with deterministic angular variation, hierarchy IDs, terminal positions and a global triangle budget. Branches are separately closed surfaces that overlap at junctions; this is not a watertight Boolean-unioned tree. Suitable as a starting point for stylized vegetation, organic props, root networks or pipes. Tips are metadata for optional leaf/attachment placement. No collision, growth simulation, skinning or foliage is inferred.

Box-projected UVs are emitted per face with explicit seams and repeat scale. UVs are not a nonoverlapping atlas and projection can cause visible discontinuities. They are intended for repeating surface textures; use triplanar shading or a dedicated unwrap when needed. The Godot check verifies imported branch count, geometry counts and UV presence. This example is independent of any consumer game.
