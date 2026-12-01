# Large terrain editing and revision-safe rebuilds

Tenth workshop batch: three reusable kernels and a worker entry point.
Reuses the existing brush/stroke, dirty chunk, and parallel-map implementations.
No new thread pool, no consumer game modifications.

| Module | Contract |
|---|---|
| terrain-patch-history.mjs | Owned integer heightfield, sparse reversible journal, revision and dirty chunks. |
| chunk-rebuild-queue.mjs | Bounded per-key revision-tagged rebuild leases, coalescing and retry. |
| heightfield-chunk-mesh.mjs | Detached halo-window world-space mesh with seam-consistent normals. |
| heightfield-mesh-worker.mjs | Default pure task export for existing Node parallel-map. |

## Sparse editing

TerrainPatchHistory owns one detached Int32Array grid. Preview invokes the
existing stroke kernel; commit requires expected revision, valid patch
old heights, and successful dirty chunk derivation before writing.
Undo and redo move the same sparse patch between stacks and increment
revision; no world-sized snapshot per action. maxEntries and maxStoredChanges
bound retained journal records, including redo. New edits drop redo and
evict oldest undo entries only after a valid commit. Oversized individual
patches are rejected with history_budget when history is enabled.
maxEntries=0 explicitly disables journaling. Versioned sparse checkpoints retain current overrides and both journal stacks;
permissions and durable file writes are caller responsibilities. readWindow
returns a detached copy with revision and bounds, not mutable world memory.

The large-grid direct experiment used a 2049 x 2049 integer grid (4198401
samples), 1000 radius-one edits (5000 changed-height records, 9000 scanned
brush cells), and 1000 undos, restoring every height. Journal retained
5000 records in redo after undoing all edits. These are operation and
storage counts, not measured runtime or heap usage. The tiny mixed editor
history example remains available for coupled field/graph/terrain edits;
this journal covers terrain only.

## Per-chunk rebuilding

ChunkRebuildQueue tracks dirty keys with latest invalidation revision and
one active lease per key. invalidate is atomic with strictly increasing
global transaction revision; keys not invalidated retain their previous
desired revision. take returns unique monotonic tokens, limited by active
capacity. Complete accepts only exact lease identity and latest desired
revision. Old work is discarded and latest queued; failed current work is
requeued. An unrelated edit does not discard a valid result. Callers must
complete or explicitly fail all leases, including failed worker batches;
there is no automatic timeout/cancellation/backoff or worker ownership in
the queue itself. Failed jobs can retry indefinitely, so bound retries
and handle permanent failures in the consumer. Do not publish results
outside the same synchronous authority boundary as complete. Previously
published meshes can remain displayed during rebuilding; label or gate
stale gameplay collision until replacement is ready.

chunkWindowBounds computes a vertex core plus one-vertex normal halo.
meshHeightfieldChunk reads just that detached window, outputs world-space
vertices, normals, UVs and upward-wound indexed triangles, including
partial boundary chunks. Neighboring chunks use identical lattice
coordinates and central differences across seams; world boundaries use
one-sided differences. Dirty invalidation must include halo=1. Changing
spacing, height scale, UV scale or other mesh configuration requires
invalidating all affected chunks. No GPU objects, LOD, caves, overhangs,
collider publication or cross-thread scene changes.

Example workshop-terrain-rebuild composes both modules with the mesh
kernel. It schedules only edited chunks; an application must separately
load initial terrain. Queue capacity equals total possible chunks so a
valid edit's dirty admission cannot overflow. Before native adoption,
stage mesh and collision resources off the authoritative scene, then swap
compatible resources at a main-thread boundary after lease acceptance.
Keep authoritative terrain separate from presentation and handle stale
geometry appropriately. The example trusts its local worker result,
stores generated meshes in memory, and is not a renderer or full world
streaming system.

## Worker and adoption validation

    node --test tests/workshop-terrain-rebuild.test.mjs
    node --test tests/workshop-terrain-workers.test.mjs
    node --test tests/adoption-profiles.test.mjs

workshop-terrain-workers uses existing parallelMap with real Node
worker_threads and detached windows. It submits two edited chunks,
modifies one while work is in flight, accepts only the unrelated current
result, then rebuilds the stale chunk at its new revision. Batch exceptions
fail outstanding leases before propagating. Workers receive no shared
world or scene objects. The worker pool creates workers per batch; this
is not persistent native Godot streaming, nor a latency benchmark.

The workshop-authoring reference bundle includes 17 explicit roots,
20 files including three transitive dependencies (campaign-branches,
heightfield-chunk-mesh, map-worker). The clean staged-package smoke
runs the existing five mixed editor tests, seven terrain tests and
one real worker test and four persistence/priority tests. The native profile now also includes the heightfield rebuild controller and its dependencies.
Seven new synchronous terrain cases and all 120 cumulative workshop
synchronous cases passed direct source-harness execution at
cb771a04e23d7dc297ef374cc63ff2e761f3f14f. Real worker thread, Node pack
hash/lock, Godot import and renderer workflows are registered but have not
executed in the current environment. No target-device performance claim.

## Persistence, native workers and performance
Checkpoint takes an immutable Int32Array base grid and caller-supplied baseId
(seed/generator/configuration/content identity). It scans the grid once and
stores only differing vertices plus retained undo/redo patches. Restore uses
the exact same base and validates schema, budgets, unique ordered overrides,
revision and journal consistency in both directions. A baseId is a contract,
not a computed checksum; use a content hash where untrusted inputs are possible.
The consumer owns bounded file parsing, atomic durable save writes and migrations.
The portable session accepts checkpoint/baseId/heights, rebuilds every chunk
on restore, and never restores in-flight leases or GPU handles.

Queue take(limit, rank) uses highest finite caller rank first and FIFO ties.
Rank is recomputed at dispatch; callers can combine player proximity, visibility,
age or starvation policy. The native controller uses nearest active focus in
chunk coordinates; persistent nearby activity may starve distant work.

Native root heightfield_rebuild_controller.gd depends on the existing
numeric_worker_pool.gd and the pure heightfield_window_worker.gd. The snapshot
callback returns PackedFloat64Array: [worldWidth,worldHeight,chunkX,chunkY,
chunkSize,spacing,heightScale,uvScale,...clippedHaloHeights]. Native chunks
are limited to 256 cells per edge to fit numeric pool and resource budgets.
The worker produces detached positions, normals and UVs; index and resource
construction is on the main thread. The controller keeps a fixed pool
generation and independent desired revisions per chunk; invalidation of one
key never cancels unrelated work. The caller must invalidate every affected
halo and snapshot the authoritative world; do not mutate through callbacks.
Dispatch uses active focus priority and pool capacity. Drain only in a safe
idle/main-thread phase, not inside physics query callbacks or flush. It stages
both resources before attaching a replacement and removing the old node.
Old geometry remains until accepted replacement; is_current is the gameplay
gate, and physics-server visibility must be confirmed at a physics boundary.
Do not treat stale collision as authoritative. No automatic collision masking,
LOD, eviction, native undo journal, or retry backoff. Explicit shutdown joins
workers and removes owned nodes. Consumer owns lifetime and coordinate transform.
If admission returns false, do not discard dirty keys; retry or pre-size capacity.

Run node --test tests/workshop-terrain-persistence.test.mjs and
node examples/benchmark-terrain-pipeline.mjs. Deterministic work gates:
66049 grid samples, 128 sparse overrides and journal changes, four rebuilt
chunks, 4356 mesh vertices. Timing samples include runtime/CPU labels; a
same-environment prior JSON report can be supplied as the optional argument
for median regression comparison (1.5x + 0.25ms tolerance, configurable in
code). CI uploads raw samples, not a universal device baseline. Use target
hardware to establish native render, physics and frame latency separately.
Godot smoke exercises actual pool dispatch, focus ordering, stale completion,
replacement collider raycast, resource rejection, and shutdown in both
repository and isolated staged adoption contexts. Native CI is required.
