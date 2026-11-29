# Procedural districts and static mesh batching

    node bin/district.mjs gatehouse 7 godot-lab/districts/gatehouse
    node bin/district.mjs roofed_hall 7 godot-lab/districts/roofed_hall
    godot --headless --path godot-lab --import
    godot --headless --path godot-lab -s check_district.gd

The examples generate original arched facades, window openings, crenellations, stairs, gable roofs and deterministic debris. Concave simple polygons use ear clipping and closed extrusion. The gatehouse and hall are visual fixtures, not finished traversable buildings; the roof is solid. No collision, navigation, floor or destructible support rules are inferred.

Static batching concatenates transformed vertices and indices by material and anchor-based spatial chunk. It preserves triangles and bounds; it neither welds nor removes hidden faces. Components can touch/intersect and aggregate topology is not a solid union. This is deliberately for immutable visual geometry, not articulated parts, gameplay destruction, transparent objects or individually interactive scenery. Chunks are chosen by part anchor rather than clipping geometry to chunk boundaries. The lab compares imported geometry and node counts, not draw calls or Android performance.

Use separate geometry for gameplay collision, destructible entities and movement surfaces. Align visual openings with authoritative game data before integration.
