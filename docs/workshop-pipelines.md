# Workshop integrated pipelines

Second batch after [game development workshop](game-development-workshop.md).
Fifteen independent JavaScript kernels and one native Godot Control. The two
examples exercise actual generated designs and original procedural asset data.

| Module | Contract |
|---|---|
| mechanic-candidates.mjs | Bounded slot enumeration with pair exclusions and canonical IDs. |
| strategy-tournament.mjs | Explicit round-robin strategy evaluation, both sides per seed. |
| difficulty-profile.mjs | Observed encounter results, sample checks, spikes relative to previous encounter. |
| ability-commitments.mjs | Authorized charge spend/restore, integer cooldown clock. |
| damage-resolution.mjs | Typed components, armor/pierce, resistance, shield, HP and overkill. |
| finite-rule-audit.mjs | Bounded finite deterministic state exploration and replayable violations. |
| limb-mesh.mjs | Closed swept ring surface along an explicit centerline. |
| skin-influences.mjs | Rest-space nearest bone segment inverse-distance influences. |
| retarget-translations.mjs | Local translation offsets scaled from source to target rest poses. |
| mesh-obj-export.mjs | Validated triangular OBJ serialization. |
| narrative-facts.mjs | Overlapping canonical fact contradiction audit. |
| editor-history.mjs | Revision-checked top-level edits, bounded undo/redo snapshots. |
| grid-hit-routing.mjs | Z-order rectangle tests with explicit modal ownership. |
| procedural-note-plan.mjs | Seeded original monophonic note events from supplied scale and roots. |
| note-synthesis.mjs | Bounded sine-tone PCM16 WAV generation with per-note envelope. |
| godot-lab/runtime/virtual_list_view.gd | Native virtualized rows via caller-supplied measured heights and factory. |

## Automated game design

    node --input-type=module -e 'import {runWorkshopDesign} from "./examples/workshop-design.mjs"; console.log(JSON.stringify(runWorkshopDesign()))'
    node --test tests/workshop-pipelines.test.mjs

Candidate grammar combines explicit options, not generated executable code.
Cost is supplied by the caller. Tournament evaluates both seat orders per
seed, never returns half a pair when budget exhausted; games must be independent
and play adapter must own authoritative legality and random state. No guarantee
of statistical independence or strategy coverage. On budget, schedule is
ordered and potentially unbalanced across matchups; do not treat partial
rankings as fair overall comparisons. Difficulty profile uses completed
trial scores (half credit for draws), excludes inadequate samples, resets
adjacent comparison after an inadequate encounter.

The original small duel fixture generates nine designs (three attack and
three guard choices), two strategies per design, 18 total. Both seats are
evaluated against each other strategy on 16 training seeds and 16 separate
holdout seeds: 4896 games per set, 9792 total. Portfolio selects six designs
using training score closeness to 0.5 and feature diversity. Holdout outcomes
are reported after selection, never used for selection. Best training
strategy Pierce/Plate/Rush scores 91.18%; best holdout Heavy/Shield/Rush
scores 90.07%. Selected designs' training and holdout scores differ slightly.
These are illustrative outcomes, not validated balance targets for a real
game. Seed streams are simple deterministic fixtures and not statistically
independent random samples. Real game evaluation needs opponent and scenario
diversity, more varied seeds and separate testing.

Damage order is flat armor (reduced by pierce), then resistance in basis
points (negative means vulnerability), then shield, HP and overkill. Each
component uses integer floor. A hit is one approved bundle, even if earlier
components defeat the target; following hits on defeated targets are blocked.
No accuracy, line of sight, critical hit roll or automatic reaction.
Ability uses and restoration are separate authorized transactions; restoring
charges does not reset cooldown. No time advance or action budget inferred.

Finite-rule audit uses a consumer-defined deterministic command generator,
transition, complete state key and invariant. BFS explores states once,
returns first invariant failure with trace or bounded status. It does not
prove stochastic correctness, liveness or completeness if state keys omit
variables or a search budget cuts exploration. Terminal and nonterminal
dead ends are explicit. The fixture checks a simple ability counter/clock
model, 15 states and 14 transitions, no violations. It is not an exhaustive
audit of the toy duel or any consumer game.

## Procedural assets and audio

    node examples/workshop-assets.mjs /tmp/workshop-assets-new

The output directory must be new. Outputs limb.obj, skin.json,
original.wav and notes.json. The mesh generator projects the previous ring
normal onto the new tangent plane, constructs circular rings and end caps,
and rejects collapsed/reversed frames. Closed topology is not proof of
self-intersection freedom or physical anatomy. No UVs, explicit normals or
material assignment. The fixture has 50 vertices, 96 triangles, 144 edges,
zero non-paired or inconsistently wound edges and positive signed volume
0.3791722262443348. Skinning normalizes inverse squared-distance weights for
nearest bone segments; caller supplies bones local to the intended limb.
This is not anatomical rig generation, deformation validation or a glTF skin.
Close unrelated bones can influence a vertex; use partitioned candidate lists
and engine tests. Translation retarget assumes compatible local rest axes;
rotation and scale track retargeting, inverse bind matrices and actual
skeletal animation remain separate work. OBJ export serializes geometry only.

Original note plan creates bounded monophonic integer pitch/duration events
from a supplied scale and root sequence. Sine synthesis creates mono PCM16
WAV with short attack/release and explicit sample rate, tempo and sample cap.
It does not recreate any existing composition, use third-party samples,
produce polyphonic instrumentation or guarantee musical quality. Notes above
Nyquist are silent; consumer selects appropriate pitches/rate. Fixture:
24 notes, 192000 samples at 24000 Hz, eight seconds, 384044 WAV bytes.
Direct tests generated and inspected the data in memory; actual file-export
smoke is registered in CI. No real rendered screenshot or audio audition
has been performed in this environment.

## UI, editor and narrative

Native virtual-list Control takes explicit measured logical row heights,
stable IDs and a factory returning an unparented Control. It mounts only
the visible interval plus overscan; caller supplies scroll offset and handles
touch/scroll gestures, stable selection, focus and anchor restoration.
Configure replaces rows and remounts, no recycling pool. Row minimum sizes
must fit supplied measured heights; no automatic measurement. Factory is
trusted and must not free mounted rows externally. Godot smoke fixture
creates 1000 button rows of 40 logical units, 200-unit viewport, checks
five mounted rows at the start, middle and clamped end. The JS virtual-list
window remains independent. Native smoke registered in geometry workflow;
Godot is unavailable in local execution, so engine result is pending.

EditorHistory clones the entire edited record per committed transaction
(not the world); use small isolated authoring records. Type/range
validation and permission checks belong to inspector-fields and caller
before applying; revisions are local to the editor. New edits clear redo.
Modal hit routing is an explicit axis-aligned viewport test, not engine
input dispatch, gesture recognition or a layout system. A modal blocks
underlying groups even on empty space. Narrative fact audit treats a
subject/predicate as single-valued canonical truth in half-open time
intervals. It does not infer semantic contradictions or police intentionally
multi-valued attributes; model them with distinct predicate keys.

## Verification and next steps

All 36 JS workshop regression cases (20 previous + 16 new) passed direct
execution of the repository source. Full Node and Godot CI still required.
Next: actual renderer-backed rig and sprite output, character assembly,
deeper strategy discovery/optimization and scenario test matrices, native
designer controls, original layered music/SFX and structured narrative
generation. No consumer modifications; no game builds.
