# Occupancy to physical layout

occupancyRegions / occupancy_geometry.gd partition labelled integer grids (zero empty) into deterministic nonoverlapping rectangles of identical nonzero kind. Exact coverage, greedy not globally minimal. boundaryWalls / boundary_walls mark empty cells next to a binary floor mask; optional diagonal corners, explicit domain boundaries (pad the mask if outer walls are needed). Reuse room realization or any consumer-authored occupancy. No inferred doors, materials, elevation, destructibility, game rules or navigation links.

Native build_boxes creates a detached Node3D containing one BoxMesh per rectangle and optionally one StaticBody3D with box shapes. x/z plane, cell size and vertical base/height explicit. Caller attaches on the main thread, chooses materials, collision layers and transforms, and verifies navigation. Reject above explicit box budget. Input rectangles assumed nonoverlapping; use regions for exact partition. No mesh batching, triangle-minimal surface, automatic occlusion or runtime rebuilding budget. Use for simple floors, walls and colliders, not final visual art. Fixture checks exact labelled coverage and real floor/wall ray alignment in Godot; no rendered quality or mobile timing claim.

    node --test tests/occupancy-regions.test.mjs
    godot --headless --path godot-lab -s check_occupancy_geometry.gd
