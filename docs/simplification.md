# Feature-constrained mesh simplification

    node bin/simplify.mjs examples/simplify.json 140 godot-lab/simplified

Accepts indexed JSON meshes (vertices, faces, optional smooth groups), ring or sweep recipes. Exports original and simplified OBJ plus a manifest. Deterministic greedy edge collapse uses accumulated plane quadrics, endpoint/midpoint candidates, manifold edge link checks, local face orientation checks and locked original sharp/smoothing-seam vertices. The displacement limit bounds distance of original vertices to their collapse representative, not Hausdorff or silhouette error.

The algorithm can stop above target to preserve features or satisfy constraints; each collapse removes two triangles. Source must be closed, consistently wound triangle geometry. CLI checks topology before/after. No UVs, skin weights, material attributes or arbitrary OBJ parsing. Not a self-intersection proof. Bounded to 8192 input faces; full adjacency rebuilds make this an offline tool.

Settings: featureAngle (degrees, default 50), normalAngle (per-step face rotation, default 65), maxDeviation (fraction of bounds diagonal, default .18), maxCollapses (default 2048). Inspect silhouettes, seams and gameplay collision separately; recipe LODs remain useful for exact profile preservation.
