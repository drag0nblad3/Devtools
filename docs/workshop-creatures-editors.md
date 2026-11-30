# Workshop creatures, competition and editors

Fifth workshop batch: twelve independently adoptable JavaScript modules.
See [character and campaign pipelines](workshop-character-campaign.md).

| Module | Contract |
|---|---|
| creature-body-plan.mjs | Seeded radial rest skeleton and symmetric limb centerline rings. |
| skin-deformation.mjs | CPU reference linear blend skinning from explicit joint matrices. |
| gait-cycle.mjs | Local periodic foot targets with stance, swing and lift. |
| mesh-deformation-audit.mjs | Triangle collapse and edge-stretch metrics for sampled poses. |
| asset-topology-audit.mjs | Indexed mesh degeneracy, duplicates, boundaries, winding and bounds. |
| competitive-policy-search.mjs | Alternating archived best responses from supplied attacker/defender pools. |
| graph-edit-transactions.mjs | Atomic revisioned edge edits with typed ports, capacity and cycle checks. |
| terrain-brush.mjs | Sparse integer heightfield brush patches and conflict-checked undo. |
| character-history.mjs | Seeded shared fictional events with eligible participants and individual histories. |
| audio-loop-crossfade.mjs | Bounded float PCM tail/head overlap for cyclic playback. |
| procedural-sound-variants.mjs | Original seeded swept-tone/noise effects with envelopes. |
| pcm-wave-export.mjs | Interleaved float-to-PCM16 WAV encoding. |

## Creature fixture

    node examples/export-workshop-creature.mjs /tmp/workshop-creature-new
    node --test tests/workshop-creatures-editors.test.mjs

Body plan generates explicit parent-first translation-rest bones from radial
attachment rings, slopes and segment lengths. One variation factor per ring
preserves rotational symmetry. The consumer authors the species proportions;
no anatomical inference, skin seam welding, collision or muscle simulation.
Gait cycle samples local foot targets along a fixed fore/aft axis. It does
not lock world feet or solve IK; combine with native gait_planner and motion_math
where appropriate. Stance support is a count, not a physical balance proof.

Skin deformation applies poseWorld * inverseBind to the rest position and
normalizes explicit weights. CPU reference is for offline validation, not
rendering; no normal deformation, dual quaternion skinning or collision.
Topology audit counts edge incidence, invalid winding, degenerate/duplicate
faces and unused vertices. Closed topology does not guarantee manifold
vertices, no intersections, connected mesh, positive outward winding or
attractive appearance; UV seam-split vertices may create intentional
boundaries. Signed volume is only meaningful for consistently closed geometry.
Deformation audit compares area and maximum edge stretch; it does not check
triangle inversions, self-intersection or unsampled poses.

Original six-legged fixture: 194 vertices, 360 triangles, 13 joints, one
periodic animation with 12 joint tracks, 14464 binary bytes. Closed topology
passes; 17 CPU sample poses pass min area ratio .3 / max edge ratio 1.8.
Observed minimum area ratio .89129766444 and max edge ratio 1.04852943244.
Separate alternating tripod local gait sampling has at least three stance
feet. Authored rotation animation is not driven by those foot targets.
No ground contact or physical locomotion proof. CLI writes glTF/bin,
manifest and four original effects. Native Godot import and four screenshot
capture fixture registered in geometry CI; actual rendering not verified here.

## Competitive policies

    node --input-type=module -e 'import {runWorkshopCompetition} from "./examples/workshop-competition.mjs"; console.log(JSON.stringify(runWorkshopCompetition()))'

For an explicit zero-sum score in [0,1], alternate worst-case then mean
best responses over retained opponent archives. Cache training pairs,
separate seed sets, cap evaluation budget, recompute final responses
against final archives. Holdout only evaluates the final pairing. This
is a pure-policy restricted-pool search, not a Nash equilibrium solver,
policy mutation or guarantee of robust generalization. The opponent pool
and legality are supplied by the game adapter. Actual toy combat fixture
uses action costs and damage resolution, three attackers and three
defenders, 24 train and 24 holdout seeds. Five rounds, 9 distinct training
pairs, 240 combat trials. Initial heavy attacker is replaced by pierce;
armor selected as defender. Final holdout attacker score 22/24. This
exposes a matchup imbalance in the illustrative rules, not a production
game or universally stronger strategy.

## Editing and narrative

Graph transaction supports explicit directed acyclic graphs with typed
input/output ports, capacity and duplicate-connection rules. Candidate edge
changes are validated together before publishing; stale or cyclic changes
leave authoritative edges untouched. No node mutations, layout UI or
intentional cycles; use a different graph contract for state machines.
Terrain brush plans sparse integer height edits within a circular footprint,
clamped to allowed limits. Apply validates all old heights before mutating
the supplied Int32Array; reverse swaps expected/target values. Single-thread
only; use caller-owned revision/locks for concurrent editors. Does not
regenerate rendering/collision, author layered terrain, or persist edits.

Character-history selects one eligible fictional event per supplied period
from local templates. All participants share an event ID, are alive and
old enough, and possess required traits at their authored location. This
is a static fictional background generator, not simulated migration,
social evolution, relationship inference, or automatically generated prose.
Location/traits are caller-supplied constant inputs. Use resulting shared
events as facts for quests/dialogue.

## Audio and QA

Loop crossfade produces a shorter cyclic clip by overlapping the tail and
head with smoothstep weights. The new wrap joins original adjacent head
samples. Does not guarantee musical phase matching, perfect derivative
continuity or absence of artifacts; audition actual clips. Sound effects
are deterministic original swept tones mixed with filtered noise, short
envelopes and variant frequency changes. WAV encoder serializes validated
interleaved float samples, no codecs, external samples or playback.
Four .25s effects at 24kHz produce 24000 total mono samples, 6000 each,
with bounded amplitude; no listening test or target-device measurement.

All 80 cumulative JS workshop cases passed direct synchronous execution
at c5349cd497740bdfd622ac27795a28ebe662ed79. Full Node and native Godot
CI remains pending. No consumer changes or builds.
