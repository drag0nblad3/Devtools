# Streamed procedural terrain, native LOD and localized navigation

Use the existing finite TerrainPatchHistory/heightfield_authority when a dense
authored map is appropriate. The new procedural mode avoids dense allocation.

## Portable adoption

- ProceduralTerrain takes an immutable deterministic integer global sampler,
  base identity, chunk size, override/revision caps and estimated cache weight.
  Signed coordinates are supported within the documented numeric domain.
  It uses the existing halo mesher and RevisionCache; mesh results are
  immutable by contract. Weight estimates numeric payload, not JS heap usage.
- Commit is revision checked, atomic across conflict, override capacity and
  dirty/revision capacity failures. One vertex may dirty several halo chunks.
  Edits do not load offscreen geometry. Checkpoints save current absolute
  overrides relative to the generator, not full meshes or worker leases.
  Restore into a fresh instance, with matching immutable base identity; the
  portable procedural class does not preserve undo history. Native authority
  and finite portable TerrainPatchHistory do.
- ChunkStream remains the independent residency planner. Sample with global
  coordinates (e.g. createGeologyNoise), not per-chunk random normalization.
  The moving-focus example composes generation, cache reuse, render LOD,
  navigation and edits. Real workers can receive detached windows; this
  example itself uses synchronous JS generation. No automatic disk paging.
- terrainNavigationTile builds outgoing cardinal lattice edges, including
  cross-chunk destinations, with caller-controlled passability and maximum
  rise. Keep tile revisions and invalidate affected halo tiles; routeCurrent
  checks captured dependencies, not global optimality. routeTerrainTiles composes a bounded set of current tiles into the existing Graph/graphRoute, returns the path and captured per-tile dependencies. It rebuilds a graph for each call; consumers with repeated queries should reuse a shared graph snapshot. Missing tiles are not implicitly traversable. This is not a Godot NavigationMesh bake or full
  agent movement planner. External obstacle/policy changes need explicit
  consumer invalidation as well.
- erosionTerrainPatch wraps thermalErosion, a closed-domain conservative
  hillslope model, and quantizes with largest remainder to preserve integer
  column mass and bedrock minima. Commit resulting patch against the same
  revision. No hydraulic erosion, tectonic dynamics, water or open-boundary
  mass transport; do not independently erode adjacent windows without a
  shared transport policy.
- terrainLodErrors bounds vertical deviation by local tile height range;
  conservative for regular lattice heightfields, loose on smooth slopes.
  Select using nearest-distance/focal-pixel approximation with hysteresis,
  visibility and full-detail fallback. It is not a general perspective
  projection proof; caller supplies a suitable camera model.

## Native Godot adoption

heightfield_authority.configure_procedural(width,height,chunk,sampler,base_id,
max_entries,max_changes,max_overrides) uses the same journal and checkpoint
as the dense authority. The sampler is called on the main thread for detached
windows or edits; it must be deterministic, immutable and return signed int32.
The finite nonnegative grid domain is capped at 16 million samples, but
procedural mode allocates no dense grid. Native and portable generator identity
must match if exchanging terrain; their checkpoint schemas are distinct.
Use controller.invalidate_resident on edits and request for newly desired
chunks. Use existing manifest/file adapters for durable saves.

The native visual LOD builder retains exact exterior lattice vertices and
compacts interior render vertices. Controller set_visual_step changes only
MeshInstance3D.mesh; full source mesh and full-resolution collision are retained.
choose_visual_step computes and caches conservative error bounds for current
geometry, accepts explicit visibility/distance/focal pixels, and can hide
visuals without affecting collision. No automatic per-camera update loop.
Weight limit is optional and estimates retained full mesh, reduced mesh and
collision triangle payload; it does not measure actual GPU/heap memory,
temporary allocations or implement automatic eviction. Reduced visual mesh
can increase total retained memory because full source remains available.
Portable mesh LRU is logical reuse of generated mesh data. Native controller also accepts an optional lod_cache_limit for a weighted LRU of alternate render ArrayMesh resources. Switching back can reuse the same resource, and edits/unloading invalidate affected entries. It never caches scene nodes or stale collision. Resident and alternate-LOD caps are independent; their sum is an estimate, not actual GPU memory. Native offscreen full chunk resource caching is not included.

## Evidence and validation

Run node --test tests/workshop-procedural-terrain.test.mjs and
node examples/benchmark-procedural-terrain.mjs. The latter records actual
runtime samples only when executed with Node and reports environment identity.
160-frame seed 17 reference: 117 loads, 105 unloads, 244 rebuilds, 68 cache hits,
12 peak resident, 313728 estimated cache bytes, 32 edits and 11 unique overrides.
800-frame seed 39: 561 loads, 549 unloads, 1200 rebuilds, 388 hits, 15 peak
resident, 160 edits, 55 overrides, 4 erosion changes and zero residual.
These are synthetic operation counts, not device frame rates.

Native fixtures check_heightfield_lod.gd and check_procedural_heightfield.gd
cover boundary counts, unchanged collision shape, visual detail selection,
and a 2049x2049 procedural authority with no dense allocation, save/restore
and worker window reconstruction. Native execution and actual frame-time
or GPU memory measurements are pending. Standalone adoption uses existing
workshop-authoring profile, including a staged reference test and native smoke.
