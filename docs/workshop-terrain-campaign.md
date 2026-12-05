# Workshop terrain and campaign validation

Seventh workshop batch: nine reusable JS kernels, three integrated examples,
and a benchmark CLI. Builds on [IK and connected content](workshop-ik-content.md).

| Module | Contract |
|---|---|
| terrain-foot-sampling.mjs | Bilinear heightfield contact, local slope and step limit. |
| stance-foot-lock.mjs | Persistent world-space stance contacts and explicit touchdown. |
| support-polygon.mjs | Convex hull of contact positions with signed static center margin. |
| body-height-planning.mjs | Intersect leg reach/height/rate constraints. |
| curved-strip-uv.mjs | Arc-length UVs on ordered swept rings, single longitudinal seam. |
| uv-overlap-audit.mjs | Uniform grid broadphase and positive-area triangle clipping. |
| campaign-solvability.mjs | Bounded authoritative campaign reachability and reverse terminal reachability. |
| instrument-synthesis.mjs | Original additive stereo PCM with per-note ADSR and release tails. |
| benchmark-samples.mjs | Caller-clocked synchronous benchmark repetitions and warmup separation. |

## Terrain locomotion

    node --input-type=module -e 'import {simulateTerrainLocomotion} from "./examples/workshop-terrain-locomotion.mjs"; console.log(simulateTerrainLocomotion().summary)'
    node --test tests/workshop-terrain-campaign.test.mjs

Heightfield grid starts at world x/z zero; cellSize is world horizontal spacing.
Each accepted sample reports bilinear height, local gradient magnitude and
normal. Outside bounds, slope and step-limit violations are explicit. Only
sampled corners are validated; no terrain collision or overhangs. Step is
relative to supplied y. Lock state persists until swing; touchdown is supplied
by caller after contact acceptance. A missing touchdown does not create a
contact. Foot locks do not independently check surface revisions or obstacles.

Static support projects accepted contacts onto the horizontal plane and
computes the convex hull. Margin is minimum signed distance to the hull's
supporting edge lines, not Euclidean distance to the polygon for outside
points. Degenerate contacts are not stable. No friction, inertia, load
distribution, compliance or dynamic balance. Body-height planner intersects
explicit leg max reach and minimum vertical offsets, with height and per-frame
rate limits. No joint-specific folded-reach or collision constraints; verify
actual reach through IK. On conflict caller must recover or stop motion.

Fixture uses a gentle authored slope, alternating six-limb gait, persistent
world-space foot locks, sampled terrain, bounded body height, static support
and two-bone IK. The example's planned footholds are chosen on a known
reachable surface; do not assume all terrain samples are valid in a consumer.
81 frames, 486 solves, no clamped targets or height conflicts, zero stance
drift, minimum support three, min static margin .578113337659461, maximum
target error 2.4835e-16, travel .96 world units. Swing is a smoothstep
interpolation with lift. No dynamic collisions, ground forces, root rotation,
native animation/render or device test. The fixture measures contact and
IK targets, not continuous between-frame geometry clearance.

## UV validation

Curved strip requires equally sized ordered rings with corresponding
vertices and noncollapsed intervals. It parametrizes cumulative centerline
distance and per-ring arc length, duplicates the closed longitudinal seam,
and emits side triangles. No cap charts, automatic mesh topology inference,
uniform texel density or seam stitching. Preserve source correspondence
when remapping weights and normals. UV overlap audit counts positive-area
intersections; shared vertices/edges are legal. Degenerate charts are invalid.
Broadphase counts cell insertions and candidate visits, not unique pairs;
budget means incomplete, not valid. Epsilon is area in normalized UV units.
The fixture merges a swept three-ring, four-sided strip into 15 UV vertices
and 16 triangles, with no positive-area overlaps. Deliberate duplicate face
is detected; visual mip/seam quality remains unverified.

## Campaign softlocks

    node --input-type=module -e 'import {runCampaignAudit} from "./examples/workshop-campaign-audit.mjs"; console.log(runCampaignAudit())'

Audit calls the actual campaign transition kernel, deduplicates canonical
node/budget/facts/visited states (transport revision excluded), then traverses
reverse edges from terminal states. Reports existence of a completion path
and whether every reachable state has some completion path. Zero-cost cycles
are finite under the explicit state key. This is existential solvability,
not a guarantee a player follows an ending path or cannot loop forever.
No stochastic events, external combat/quest effects or unmodeled actions.
Budget returns no solvability claim. State/transition caps bound exploration
count, not CPU time; each transition revalidates the supplied campaign graph.
Use small explicit models first. First fixture: 4 states, 5 transitions, one
trapped state after shortcut without key. Adding a return edge alone exposed
another trap: repeat key collection exhausted budget. Final fix makes key
collection conditional on not already holding it. Repaired fixture: 6 states,
10 transitions, no trapped states.

## Competitive strategy development

    node --input-type=module -e 'import {runEvolvingCombat} from "./examples/workshop-evolving-combat.mjs"; console.log(runEvolvingCombat())'

Both evolving populations use the same actual toy combat rules and discrete
power, guard threshold and stamina reserve parameters. Each evaluation plays
both seats with the same seed and averages the attacker score and reversed
defender score; this removes deterministic first-player scoring asymmetry,
but does not prove independent random samples. Separate train and holdout
seeds. Eight rounds, 24 training pairs, 408 score calls (816 duels); both
select power 2 / guardAt 0 / reserve 0. Final pairing holdout score .5;
both score 1 against the initial policy in independent holdout comparisons.
An illustrative test of the method, not a production-game balance result,
global optimum or proof against untested strategies. Search uses pure policies
and local mutations, not mixed equilibrium.

## Audio and measurement

Instrument synthesis renders original supplied pitch/duration notes in
seconds, additive harmonics below Nyquist, equal-power stereo pan and ADSR
envelopes with release tails. Peak limits are not perceived loudness;
zero release or attack can produce discontinuities. No existing music
or external samples. Float PCM can be serialized with pcm-wave-export.
No listening evaluation or native audio playback performed.

Benchmark collection requires synchronous case callbacks, monotonic caller
clock and identical workload settings for later comparisons. Warmups are
excluded from recorded durations. It does not isolate GC, CPU thermal state,
hardware or asynchronous work. Benchmark CLI uses Node perf_hooks and
reports raw samples suitable for performance-regression; no portable absolute
speed thresholds. The regression verifies deterministic injected-clock
collection, not actual device performance.

    node examples/benchmark-workshop-terrain.mjs

All 103 workshop JS cases passed direct synchronous execution at
58855de764cff4a95f36aff06fb0e464d55822f1. Full Node/Godot CI unverified.
Native graph and terrain editor surfaces, device profiling and renderer
baselines remain outstanding. No consumer changes or builds.
