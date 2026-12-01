# Workshop adoption and recovery

Eighth workshop batch: four portable kernels, two optional native Controls,
and a narrow executable adoption profile. Existing workshop tools remain
independent. See [terrain and campaign validation](workshop-terrain-campaign.md).

| Tool | Purpose |
|---|---|
| foothold-selection.mjs | Reject steep, out-of-bounds, excessive step and IK-clamped contacts; rank supplied candidates. |
| support-step-admission.mjs | Admit prioritized lifts only if remaining contacts meet a static margin. |
| animation-pose-blend.mjs | Stable-ID compatible local TRS pose blending, shortest-arc normalized quaternion lerp. |
| asset-release-gate.mjs | Require explicit matching revision/settings evidence for every mandatory check. |
| runtime/graph_editor_view.gd | Native GraphEdit single input/output proposal surface. |
| runtime/heightfield_brush_view.gd | Bounded 2D heightfield preview and click-to-brush proposal. |

## Start with one tool

From a pinned checkout, select a native or portable entry point:

    node bin/adopt.mjs plan . workshop-authoring native - "$(git rev-parse HEAD)"
    node bin/adopt.mjs plan . workshop-authoring reference - "$(git rev-parse HEAD)"
    node bin/adoption-smoke.mjs . workshop-authoring
    node --test tests/workshop-adoption-recovery.test.mjs

Native roots: virtual list, slot drop, property inspector, graph editor and
heightfield brush. Reference roots: editor history, inspector field validation, slot transaction, graph
transaction/layout, terrain brush/chunks, asset release, UV/topology/deformation
audits, campaign solvability and render suite audit. Campaign-solvability
brings its campaign-branches dependency. The existing planner, pack and
lock workflow stages source without modifying a consumer project. The isolated
native smoke stages the five controls and executes four fixtures, including
the graph/brush proposal fixture. CI is registered, not yet confirmed.

For offline generation and evaluation, choose individual roots instead of
adding unrelated modules. Examples of selective roots:

| Goal | Portable entry points |
|---|---|
| Creature authoring | creature-body-plan, limb-mesh, skin-influences, skeleton-rest, skinned-gltf |
| Local movement | two-bone-pose, foothold-selection, support-step-admission, stance-foot-lock, body-height-planning |
| Asset QA | asset-topology-audit, uv-overlap-audit, mesh-deformation-audit, render-suite-audit, asset-release-gate |
| Combat design | coevolving-policies, action-costs, damage-resolution, scenario-test-matrix |
| Campaign QA | campaign-solvability, quest-objectives, stateful-dialogue |
| Original audio | instrument-synthesis, ambient-layer-synthesis, pcm-wave-export |

Use bin/tool-bundle.mjs with explicit lib/...mjs paths. It discovers literal
local dependencies; review dynamic references separately. See
[integration guide](integration-guide.md) for staging and rollback.

## Native editor adapters

Graph view creates one input and/or output port per supplied logical node,
draws supplied connections, and emits connection_proposed with stable
logical IDs, port indices, current revision and remove flag. Configure from
authoritative state; do not trust the visual proposal. Consumer maps port
indices to its own typed port IDs, validates capacity/cycles and revision,
commits, then refreshes the view. Node layout positions are presentation
only; persistent drag positioning, multi-port typing, selection, undo and
arbitrary node creation are not implemented by this view.

Heightfield brush displays at most 128x128 integer samples, maps a click
within local Control bounds to a sample index and emits cell/radius/delta/
revision. Consumer validates revision and applies a brush patch, computes
dirty chunks, rebuilds mesh/collision and refreshes. No 3D ray picking,
continuous stroke merging, touch gesture tuning or threaded rendering.
Neither control changes game state. Existing property, virtual list and
slot proposal controls use the same consumer-authority principle.

## Locomotion and assets

Foothold selection samples an explicit terrain and candidate list, filters
slope and step violations, checks two-bone reach and selects minimum target
distance plus slope penalty. It does not search arbitrary surfaces, query
colliders or infer available movement. If unavailable, defer the step or
replan. Support step admission simulates removal of contacts in priority
order; a lift must retain a stable polygon and requested margin around the
predicted center. Caller owns world foot locks, body prediction and
actual timing. This is a static filter, not dynamic recovery or physical
balance simulation. Pose blend assumes compatible local TRS frames and
uses nlerp, not constant-angular-speed slerp, IK or constraint enforcement.
All three produce data or intentions only.

Asset release gate requires every named check for the exact revision and
settings. Missing, fail, incomplete and incompatible evidence block the
asset. It consumes caller-provided evidence, not an independent signature,
content hash or provenance verifier. The integrated regression produces a
closed swept mesh, unwraps its side strip (27 UV vertices) and validates
both. Missing renderer evidence keeps the asset blocked. Do not claim
visual quality from numeric tests alone.

## Verification and limitations

108 cumulative workshop regressions passed direct JS execution at
44eead9cec2dfa34c378ff9e798452f59b4d3cde. Direct execution uses a synchronous
source harness with plain-data clone and assertion adapters, not native
Node test execution. Full Node, pack staging, Godot parser/renderer and
standalone native fixture CI remain unverified. No consumer changes or
builds. Before merging, verify both workflows on the exact head.

## Integrated authoring and refresh hardening

    node --test tests/workshop-editor-integration.test.mjs
    node --test tests/adoption-profiles.test.mjs

The single-stamp planner and new planTerrainStroke share one brush
implementation. A stroke applies ordered stamps against a sparse overlay
and returns one net patch, sorted by vertex index. Clamp after each stamp,
not after summing deltas; overlapping strokes preserve sequential semantics.
maxCells bounds scanned cells across all stamps, maxChanges bounds distinct
staged changed indices even if a later stamp cancels the change. A budget
result returns no partial patch. The grid remains untouched until
applyTerrainPatch validates all expected heights and commits, or reverses
the patch. Use a revision check in addition to height comparison when
other state or permissions can change.

The small example workshop-authoring-session composes field proposals,
typed graph transactions, sparse terrain stroke planning and dirty chunk
derivation before publishing one EditorHistory change. Stale revisions,
invalid fields, graph cycles and terrain budgets leave the session
unchanged. Undo/redo restore the entire edit and identify affected chunks.
This example intentionally uses a tiny grid and full detached history
snapshots; for large terrain retain sparse patches and bounded command
history, not full world copies. Consumer owns persistent saves, actual
mesh/collision invalidation and authorization.

Native graph refreshes now use non-recycled presentation node names per
configuration generation; delayed signals for removed nodes are rejected.
Property controls bind their generation when connected, so an old detached
control cannot emit an edit labeled with a newer revision. Both views and
the heightfield view reject decreasing revisions. Create a fresh view for
a different document/revision domain. The graph and inspector smoke
fixtures check stale callbacks; real gestures and Godot parsing still
need CI verification. The heightfield click view still emits individual
brush proposals; consumer may aggregate input samples into a stroke.

The reference profile now includes inspector-fields explicitly: 13 roots,
14 files with campaign-branches. The native profile retains five roots.
The package test stages and hash-verifies the reference-only bundle,
copies its files into a clean temporary consumer layout, and runs the
five integrated editor cases there using real Node in CI. It does not
modify consumer repositories or test native/portable parity.

The subsequent [large terrain editing and rebuild pipeline](workshop-terrain-rebuild.md) adds sparse terrain-only history, per-chunk rebuild coordination and the existing worker pool integration to the authoring profile. Current reference closure: 17 roots, 20 files; staged smoke now includes 13 integrated editor/terrain cases (including real worker threads, pending CI).
