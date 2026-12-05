# Workshop IK and connected content pipelines

Sixth workshop batch: nine reusable JavaScript kernels.
See [creatures and editors](workshop-creatures-editors.md) for prior tools.

| Module | Contract |
|---|---|
| two-bone-ik.mjs | Analytic two-segment solve with explicit pole and reach clamp. |
| two-bone-pose.mjs | Local rotations from identity rest chains to solved targets. |
| bone-socket-transforms.mjs | Compose posed bone affine matrix with rigid local equipment socket. |
| planar-uv-islands.mjs | Connected consistently wound coplanar faces packed as padded planar charts. |
| terrain-edit-chunks.mjs | Vertex-height edit to affected cell mesh chunk IDs with optional halo. |
| editor-graph-layout.mjs | Layered DAG layout from explicit node extents and edge dependencies. |
| history-quest-seeds.mjs | Actor-known event observations to eligible objective seeds. |
| coevolving-policies.mjs | Alternating one-gene mutation and archived opponent search with holdout. |
| ambient-layer-synthesis.mjs | Original cyclic stereo filtered noise and integer-cycle tone layers. |

## Locomotion and sockets

    node examples/export-workshop-ik.mjs /tmp/workshop-ik-new
    node --test tests/workshop-ik-content.test.mjs

The analytic solver preserves segment lengths within numerical tolerance and
reports reach, clamp and end-target error. Pole determines bend plane, with
a deterministic fallback for collinear cases. Pose conversion assumes two
identity-rest-rotation bones with a shared parent coordinate frame and no
nonuniform scale in that frame. It aligns segment axes using shortest arc
quaternions; twist limits, complex hierarchies, singularity smoothing,
constraints and ground contact are not solved. Consumer converts into
its parent coordinates and selects feasible foot positions. Socket transform
is posed bone matrix multiplied by a local affine matrix; consumer owns
rigid accessory compatibility, collision and visual placement.

The six-legged fixture uses the earlier body plan, local gait cycle, mesh,
skin influences, CPU deformation audit and skinned glTF exporter. Unlike the
previous authored periodic rotation example, each sampled joint pose is
solved from actual target positions. It reconstructs endpoint positions from
forward matrices and checks each pose, plus a moving equipment socket.
17 samples, 102 reachable targets, no clamps or failures, max target error
2.72e-16 and forward error 5.98e-16, min area ratio .9234067798 and max
edge ratio 1.029096164. Minimum stance count 3. 194 vertices, 360 triangles,
13 joints, 12 rotation tracks, 16384 binary bytes. This is offline sampled
validation; between-key interpolation, world foot locking, terrain alignment,
stability, clipping and aesthetic deformation are not verified. CLI writes
animated glTF and ambient WAV; full native render remains unverified.

## UVs and authoring

Planar UV islands join only adjacent consistently wound faces sharing an
edge and within a seed face's plane and normal tolerances. Nonmanifold
edges are barriers. Vertices are shared within an island and duplicated
across seams, preserving source face order and optional attributes.
A two-triangle quad becomes 1 chart and 4 UV vertices, versus 2 charts
and 6 vertices using per-face layout. Fixed square charts preserve aspect
ratio but not uniform texel density across islands. Input planar geometry
must not self-overlap; no geometric overlap detection, curved surface
unwrap, optimal packing or texture mip guarantee. For chart material bake,
all faces in an island must share compatible material treatment or use
separate input meshes/charts.

Graph layout computes longest prerequisite levels, then stable vertical
placement of given node widths/heights. Cycles return explicit failure,
not an automatic feedback layout. Graph edits are still authorized by the
separate graph-edit-transactions module. Terrain chunks operate on
heightfield vertices, not cells: seam vertices touch adjacent cells in
all neighboring chunks, plus optional halo for derived normals. Caller
must regenerate dirty geometry and collision, schedule async rebuilds,
and handle budget failures with a full rebuild or retry. Neither module
implements an interactive native editor.

## Local narrative and policy evolution

History quest seeds require an observation for the specific actor at or
before current tick, latest observation confidence threshold, event kind
and age. Caller authorizes observed event kind/location; participant names
are limited to explicitly knownParticipants, validated as a subset of
the event record. Confidence is not independently verified truth. A later
observation can replace earlier known participant names; caller may provide
merged knowledge if appropriate. Generated objectives are proposals, not
automatically granted quests or rewards. Retain IDs to avoid duplicate
granting. Example generates three fictional shared events, one observed
eligible quest (only smith known), then advances one objective and conditional
dialogue. No natural-language story text or hidden fact leakage claimed
beyond the explicit schema.

Coevolution mutates one discrete parameter of the current champion per
proposal, alternates attacker and defender, caches training pairs, retains
champions in separate archives, ranks by minimum score against opponent
archive and then mean. Selection never uses holdout; final pairing receives
one holdout evaluation. Both trial and ranking/proposal budgets are
explicit. Pure-policy local search, not global optimum, mixed equilibrium,
neural evolution or adversary completeness. Example test uses illustrative
power/armor score formula; 26 calls, final power 3/armor 3, score .5.
For actual combat use a deterministic adapter and broad opponent/scenario
sets; previous competition example runs actual combat with a predefined pool.

## Ambient audio

Synthesis produces original stereo float PCM. Integer-cycle tones and
modulation wrap periodically; filtered noise initializes to cyclic steady
state using the computed filter correction. Mix has a bounded peak and
explicit sample/operation budgets. It is not a room acoustics simulator,
sample library, musical composition system or guaranteed perceptually
seamless loop. Audition the output; codec and device playback outside.
The export example encodes four seconds (96000 stereo frames at 24kHz)
with existing PCM16 encoder. Direct tests inspect deterministic sample
data; native playback and file smoke pending CI.

All 91 cumulative JS workshop regressions passed direct synchronous
execution at f30b44daab68f22f41dfcc98ffdac82ad3bbab8c. Full Node/Godot
CI pending; no consumer changes or builds.
