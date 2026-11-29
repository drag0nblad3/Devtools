# Chunked heightfield terrain and scatter

    node bin/terrain.mjs examples/terrain.json godot-lab/terrain

The terrain generator produces deterministic, open heightfield OBJ meshes with world-space positions, world UVs and finite-difference normals. Neighboring chunks share the exact same lattice-edge positions and normals, including at negative coordinates. Use identical terrain settings for every chunk. Meshes currently use world coordinates: do not translate them a second time. Chunk-level LOD transitions, caves, overhangs, erosion simulation and collision are not implemented.

Seeded scatter is stateless per world grid cell, filtered by slope and height, then thinned by deterministic neighboring priorities. Independent chunk generation preserves the minimum horizontal spacing across boundaries. It returns placement IDs, world position, up normal, yaw and uniform scale; the game chooses which assets and collision behavior to use. Cells must divide chunk span. This is an approximate deterministic distribution, not globally maximal Poisson disk sampling.

Terrain height is sampled analytically; a scatter point may differ slightly from the piecewise-linear rendered mesh between vertices. For exact contact, use raycasts or game geometry after loading. Keep gameplay terrain semantics, movement costs and collision separate.
