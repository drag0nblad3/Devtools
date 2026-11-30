# Workshop production pipelines

Third batch of [game development workshop](game-development-workshop.md).
Fourteen standalone JavaScript tools and one optional native drag adapter.
See [integrated pipelines](workshop-pipelines.md) for the prior primitives.

| Module | Contract |
|---|---|
| discrete-strategy-search.mjs | Seeded bounded evolutionary discrete search, training selection and independent holdout. |
| counterexample-reduction.mjs | Replaying deletion-based reduction of a specific failing action script. |
| scenario-test-matrix.mjs | Bounded explicit scenario/seed cross product with reproducible failure coordinates. |
| action-costs.mjs | All-or-none action resource spend, authorized credit/reset, capacities. |
| conditional-effects.mjs | Explicit scalar fact predicates yielding ordered effect intentions. |
| target-selection.mjs | Explicit visible/relation/range candidate selection. |
| skinned-gltf.mjs | glTF 2.0 JSON and binary, positions, normals, skin joints, weights, inverse binds, rotation clips. |
| rotation-retarget.mjs | Quaternion rest-delta and optional local-basis retarget, sign continuity. |
| sprite-sheet-frames.mjs | Fixed-grid view/pose frame manifest and pixel budget. |
| stateful-dialogue.mjs | Revisioned scalar facts, conditional choices and atomic fact updates. |
| quest-objectives.mjs | Dependency-ordered event-driven objective progress. |
| drag-drop-transaction.mjs | Unique slot custody, revision and both-direction compatibility for swaps. |
| polyphonic-audio.mjs | Bounded original stereo additive harmonic PCM16 WAV generation. |
| performance-regression.mjs | Workload-keyed median/p95 comparisons and explicit acceptance thresholds. |
| godot-lab/runtime/slot_drop_control.gd | Native drag preview and drop proposal signal. |

## Optimization and verification

    node --input-type=module -e 'import {optimizeWorkshopPolicy} from "./examples/workshop-optimization.mjs"; console.log(JSON.stringify(optimizeWorkshopPolicy()))'
    node --test tests/workshop-production.test.mjs

The search operates on discrete parameter values, fixed caller-supplied
seed sets, and a deterministic evaluation adapter. It caches training scores,
combines elite genes and mutates one parameter per proposal. Initial random
population and elite choices may contain duplicates; proposal and evaluation
budgets remain explicit. No global-optimum guarantee. Holdout scores do not
affect ranking or selection; use independent evaluation again after any
holdout-driven redesign. A budget stop can leave holdout scores null. The
seed sets must not overlap; the caller must use independent effective
random streams and not collapse distinct seed values.

The original toy combat example uses action-cost and damage tools to
optimize stamina expenditure, reserve and guard threshold. Search seed 17:
28 of 36 possible configurations, 12 generations, 212 proposals, 1536
seed-policy score calls, each covering three opponent profiles (4608 combat
trials). Best training policy guardAt 4, attackCost 3, reserve 0. It scores
1 in training and holdout, while the baseline scores 92.71%, 0% and 46.875%
against balanced, aggressive and armored opponents respectively. The
holdout scenario matrix checks both policies across three opponents and
48 seeds (288 cases), 102 nonwins all from baseline. This is a simple
illustrative system; an optimum here is not a balanced production game
or evidence of universal AI strength. Example also reduces a synthetic
six-command failure to two spends using 14 checks. Reducer preserves the
specific predicate supplied by the caller; it does not guarantee global
minimum or preserve semantics outside that predicate. Scenario matrix
reports thrown errors as failures, not as successful completions.

Performance checks compare observed samples with matching workload keys,
explicit minimum count and median/p95 ratio/absolute tolerance. They do not
measure time themselves, control hardware variance or prove significance.
Use target-device profiling; do not compare different settings under a
reused workload identifier. Unknown/insufficient comparisons are not passes.

## Rules and story

Action costs spend all resources atomically or none. Credits and resets
are caller-authorized and capped. No automatic phase regeneration.
Conditional predicates use supplied scalar facts only; missing facts never
match, including neq. Ordered intentions are not effects execution; commit
authorized effects through the real action transaction. Budget stops do not
publish partial intentions for the current event. Target selection is an
explicit Euclidean distance/visibility filter, not collision geometry,
line of sight, grid measurement or hidden-state access.

Dialogue requires matching scalar facts, current revision and authorized
choice. Choice fact updates and cursor advancement occur together; terminal
nodes have no choices. It does not apply rewards, execute scripts or
guarantee every state can reach an ending. Use finite-rule-audit on a bounded
adapter for stateful reachability. Quest objectives accept authoritative
event quantities, require an acyclic dependency graph and use opening
completion per event; one event cannot unlock and progress its dependent
objective. One event may apply to multiple independent objectives; use
consumer scoping and durable deduplication for unique counted events.
No implicit quest rewards or campaign transitions.

## Animated rigs, sprites and original music

    node examples/workshop-rig.mjs /tmp/workshop-rig-new
    # For native validation, generate into godot-lab/workshop-rig, import and render:
    godot --headless --path godot-lab --import
    xvfb-run -a godot --audio-driver Dummy --path godot-lab --rendering-method gl_compatibility -s rig_sprite_gallery.gd

The directory must be new. The exporter writes external binary glTF 2.0:
parent-first single-root bone hierarchy with translation-only rest transforms,
smooth area-weighted normals, four padded joint indices and normalized
weights per vertex, inverse world-rest translations and optional normalized
quaternion rotation tracks. Binary buffer views are four-byte aligned;
positions/animation times have explicit accessor bounds. The mesh and
skeleton are separate scene roots with identity mesh transform. No UVs,
material textures, bind rotations/scales, morphs, general skeleton import,
automatic full-body anatomical rig or skin deformation quality guarantee.
Bone rotations are authored local rest-space channels; the separate
retargeter computes local rest deltas and applies an explicit basis
conjugation and target rest rotation. It does not infer basis correspondence,
preserve world-space constraints, or solve IK.

Fixture actually generated in memory: 82 vertices, 160 triangles, two
bones, one bend animation, 5084 binary bytes, four 256x256 frame slots
in a 512x512 sprite manifest. The Godot fixture imports the glTF, requires
a Skeleton3D and AnimationPlayer, seeks two poses, checks lower-joint
rotation changes, captures two camera views of each pose and combines
them into one PNG. CI artifacts are registered; no native render or
import success is asserted before actual workflow verification. Sprite
manifest is layout metadata, not a renderer. Fixed fixture background is
opaque; transparency, pivot refinement, antialiasing and visual QA are
future work. Actual pose silhouette and deformation should be reviewed.

The stereo audio fixture combines 24 original generated melody notes
and eight bass notes, additive sine harmonics, pan and short per-note
envelopes, with peak limiting to 0.95. Result: 192000 stereo frames at
24000 Hz, eight seconds, 768044 PCM16 WAV bytes. Harmonics beyond Nyquist
are omitted, input harmonics normalized per voice, peak limiting is
not perceptual loudness normalization. Explicit operation/sample budgets
bound synthesis. This is original procedural music, not imitation of
existing songs, and no listening test has occurred. Richer instrumentation,
effects, loop seams and adaptive playback remain separate.

## Native slot presentation

Slot transaction is a pure preview/commit calculation from explicit
authoritative slot state, global revision, item identity, allowed kinds
and swap permission. It never edits caller state in place; consumer
authenticates and commits returned result at the current revision.
Native Control uses Godot drag preview, accepts explicit item kinds,
rejects stale revisions and emits drop_requested(source,target,item,revision).
It does not mutate either slot, automatically accept swaps, update
inventories or authenticate arbitrary drag data. Connect signal to
authoritative adapter, then reconfigure both slots on accepted change.
The native smoke calls the drop callback directly for stale/current
data; actual device gesture behavior and visuals require engine/device
testing. No consumer integrations.

## Validation

First 50 cumulative workshop JS regression cases passed direct execution;
the additional optimization fixture is retained as a regression. Actual
file export, Godot import and renderer capture are registered in CI.
No full Node/Godot CI success, rendered image quality, audio quality,
or device performance claim without those tests.

**Subsequent extension:** the [character and campaign pipeline](workshop-character-campaign.md) adds optional UVs, supplied normals, one PBR material and external PNG base color, plus full positive-scale TRS rest hierarchy and inverse binds to the exporter. The older translation-only fixture remains supported.
