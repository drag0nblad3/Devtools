# Workshop character and campaign pipelines

Fourth workshop batch: thirteen independent JS kernels and an optional
native debug property editor. Extends [production pipelines](workshop-production.md).

| Module | Contract |
|---|---|
| pareto-front.mjs | Bounded exact non-dominated selection over explicit measured objectives. |
| adversarial-policy-audit.mjs | Rank explicit policy populations by worst challenge mean, then overall mean; independent holdout. |
| pacing-sequence.mjs | Bounded beam search of unique content beats against target intensity and budget. |
| campaign-branches.mjs | Revisioned conditional branch transition with explicit costs and facts. |
| quest-template-generation.mjs | Seeded eligible templates in parent-first objective slots. |
| character-mesh-assembly.mjs | Merge transformed independently skinned parts with explicit bone remapping. |
| triangle-uv-layout.mjs | Padded per-face planar UVs, seam duplication and preserved normals/weights. |
| chart-material-bake.mjs | RGB color or explicit tile fill, edge-clamped padding. |
| mesh-vertex-normals.mjs | Shared area-weighted normal computation. |
| skeleton-rest.mjs | Parent-first local TRS, world rest matrices and inverse bind matrices. |
| audio-environment.mjs | Distance/occlusion gain, pan, cutoff, delay and bounded voice admission. |
| instrument-envelope.mjs | ADSR amplitude samples including early note release. |
| render-suite-audit.mjs | Require matching render case keys/settings and explicit pixel limits. |
| godot-lab/runtime/property_inspector_view.gd | Debug-only typed numeric, boolean and text editor proposals. |

## Character export

    node examples/export-workshop-character.mjs /tmp/workshop-character-new
    node --test tests/workshop-character-campaign.test.mjs

New directory contains character.gltf, character.bin, character.png and
manifest.json. The original stylized segmented figure uses four explicitly
authored parts and bone assignments; it does not infer anatomy, weld seams,
solve self-intersection, or guarantee attractive deformation. Part assembly
applies positive uniform scale and translation; bones and remapping are
provided by the caller in a consistent shared rest space. Compute normals
before seam duplication to preserve smoothing. Per-triangle planar charts
avoid shared UV overlap but duplicate vertices and waste atlas space; no
automatic island merging, mip-aware padding guarantee or low-distortion
optimization. RGB bake fills entire chart rectangles and edge-clamped
padding with constant color or nearest sampled tile. It does not bake
lighting, ambient occlusion, normal maps or source surface correspondence.

The glTF exporter now accepts optional UVs and normals, one PBR material
with base color/roughness/metallic factors, and one optional external PNG
base-color texture. Skeleton-rest provides parent-first local translation,
normalized quaternion rotation and positive nonzero scale; computes world
matrices and affine inverse binds. Rest frames must match geometry and
skin weights; rotation tracks remain absolute local quaternion keys, not
automatically composed deltas. Translation/scale animation, multiple
materials, tangent space, texture transforms, and production-grade rigging
remain separate work. Older untextured export fixtures remain supported.

In-memory fixture output: 4 parts, 104 original vertices, 192 triangles,
576 UV vertices, 4 bones, one gesture clip, 280x280 RGB atlas (76800
covered pixels), 33724-byte binary. Native import and screenshot fixture
registered in Godot CI, which is not verified locally. PNG uses existing
pngRGB encoder. No screenshot or audio audition claimed.

## Campaign and optimization

    node --input-type=module -e 'import {runWorkshopCampaign} from "./examples/workshop-campaign.mjs"; console.log(JSON.stringify(runWorkshopCampaign()))'

Pacing uses caller intensity targets, content cost, prerequisite beats and
same-kind repetition penalty. Beam width may prune the only feasible
solution; shortfall does not prove no solution. Templates choose weighted
eligible variants from explicit facts; slots require earlier slots, emit
quest-objectives-compatible data, and do not generate prose or validate
world feasibility. Campaign edges require matching scalar facts, current
revision, permission and sufficient budget; once means destination not
previously visited. No implicit reward transfer, quest validation, saving,
or story decisions outside the supplied data. Fixture orders five beats
exactly at target intensities for 11 budget, completes three generated
objectives using explicit events, then chooses an authorized ending.

Adversarial audit ranks existing policies using worst measured challenge
mean and mean tie break; evaluate callback owns actual simulation and
opponent decisions. Only best training policy gets holdout scores. This
does not perform adversary search or guarantee robustness beyond supplied
challenge set. Pareto front requires all supplied objectives, exact pairwise
dominance, and returns budget without partial claims; duplicate metrics
can both be non-dominated. Fixture uses a fixed illustrative payoff table,
not actual combat simulations: guard worst .65, adapt .55, rush .15;
adapt has higher mean than guard. Guard and adapt are non-dominated.
The preceding workshop-optimization example remains actual toy combat.

## UI, audio, QA

Property inspector is debug-build-only, accepts explicit fields and
revision, emits edit_requested(field,value,revision); consumer validates
authorization, stale revisions, ranges and authoritative commit. It
never modifies underlying entities. Controls display prospective edits;
reconfigure after rejected/accepted changes. No enum, nested object,
multi-selection or reflection yet. Native smoke invokes proposal
callback rather than real gesture. Device/engine behavior unverified.

Environmental audio uses explicit occlusion and known distances, inverse
square attenuation, right-axis pan, simple cutoff estimate and propagation
delay. It does not compute occlusion or apply filtering/playback.
Envelope evaluates independent ADSR amplitudes; it is not yet integrated
into existing WAV renderer. Use supplied seconds or consistent units.
Render suite audit consumes metrics from decoded pixel comparisons and
checks expected IDs, settings and thresholds; it does not itself capture
or decode screenshots. Baseline management and real renderer variance
remain caller responsibilities.

All 66 cumulative workshop regressions passed direct JS execution at
2985f2006c348b0b0324c8b5ff442883d962813d. Node CLI and native Godot CI
remain pending. No consumer changes, multiplayer, localization or
accessibility-specific tooling.
