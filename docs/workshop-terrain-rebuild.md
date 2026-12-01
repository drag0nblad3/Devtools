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

The workshop-authoring reference bundle includes 19 explicit roots,
22 files including three transitive dependencies (campaign-branches,
heightfield-chunk-mesh, map-worker). The clean staged-package smoke
runs the existing five mixed editor tests, seven terrain tests and
one real worker test, four persistence/priority tests and four streaming/LOD tests. The native profile now also includes the heightfield rebuild controller and its dependencies.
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
chunk coordinates; every configured Nth successful dispatch slot goes to the oldest ready key.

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
Do not treat stale collision as authoritative. No automatic collision masking or retry time backoff. Native authority,
explicit eviction, bounded retry and render-only reference LOD are described below. Explicit shutdown joins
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

## Native terrain authority, streaming, and LOD
The optional heightfield_authority.gd owns a detached base and current packed
integer grid, and a sparse override map. Commits take parallel packed indices,
old and new heights, validate conflicts, compute the same one-vertex normal
halo invalidation as the portable authority, and optionally call a synchronous
admission callback before mutating. Pass controller.invalidate for atomic
queue admission; do not reenter authority or controller in callbacks. Configure
once, initialize controller at authority revision with a selected set of
chunks (all_chunks is suitable for small worlds). snapshot is directly usable
as the controller callback. travel(expected,true/false,admit) is undo/redo.
Native checkpoints use packed arrays and are NOT the portable JSON schema.
Base identity is caller supplied. Restore into a fresh configured authority
with matching limits, validates both journal directions, then rebuilds from
authoritative state. SaveManifest and SaveFile can provide checksum, component
validation and backup recovery; a dedicated isolated adoption fixture covers
that composition. This does not authenticate malicious saves.

The controller has independent dirty/in-flight/resident count caps.
request(keys,current_revision) admits unloaded keys without inventing an edit.
unload(key) cancels work and detaches owned scene resources; a re-request
snapshots current authority. A cancelled active worker may still consume a pool
slot until it exits. Failure attempts are bounded, blocked() reports reasons,
retry(key) resets attempts, and newer invalidation clears prior failures.
A resident cap blocks publication rather than silently evicting gameplay
collision. Caller chooses eviction and can retry after releasing space.
Use existing ChunkStream for higher-level hysteresis where appropriate;
the controller does not implement a second world-streaming policy.
Every fair_every successful dispatches reserves the oldest ready key.
drain accepts an optional soft microsecond cap; a single resource build may
exceed it. Never promise a hard frame-time limit for an indivisible engine call.
Counts bound objects, not actual VRAM bytes.

reduceHeightfieldMesh is a render-only reduction of an existing full-resolution
heightfield mesh. Interior coarse tiles use a center fan; exterior lattice
vertices, normals and UVs remain identical at every detail level. The full
resolution mesh remains the collision oracle. This is not an adaptive
geometric-error estimator, native LOD swap, morph or CPU generation speedup.
A 32x32-cell flat reference chunk yields 2048/1088/352/176/136/128 triangles
at steps 1/2/4/8/16/32, respectively. Mixed detail and partial-edge seam tests,
projected area, positive winding, and atomic triangle budgets cover the
reference. AdaptiveWorkBudget estimates a per-item cost from explicit elapsed
samples, reacts immediately to expensive work and recovers gradually. A minimum
allowance can exceed a predicted budget; zero available time yields zero work.
No timing claim without real measurements.

Native tests: check_heightfield_authority.gd, check_heightfield_rebuild.gd,
check_heightfield_adoption.gd. Portable: node --test
tests/workshop-terrain-streaming.test.mjs. All are registered in CI/adoption;
Godot engine execution remains unverified until the queued workflow completes.

For streamed worlds, use invalidate_resident as the authority admission callback after initial controller revision setup: unloaded keys are not queued, while global revision still advances, and later request uses the latest authority. all_chunks is capped at 100000 by default and returns an empty array if the enumeration exceeds its budget; use explicit visible keys for large worlds. Native fairness/capacity regression includes repeated nearby work, reserved oldest dispatch, blocked publication, explicit eviction, and offscreen-edit reload.

See [procedural terrain streaming and native LOD](workshop-procedural-terrain.md) for the thirteenth workshop batch. Native authority now also accepts a deterministic base sampler without dense arrays; native visual switching, estimated resident payload limits and error-based detail selection are available. The earlier render-only reference limitation applies to the previous revision. The authoring reference package now expects 26 roots/34 files and 29 isolated test cases; engine and package execution remain pending CI.
