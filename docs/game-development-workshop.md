# Game development workshop

First non-simulation toolkit batch. Twenty standalone reference kernels
extend existing simulation, tuning, content, audio, animation and QA tools.
They are intentionally data-driven and do not change consumer projects.

| Area | Module | Contract |
|---|---|---|
| Balance | dice-distributions.mjs | Exact weighted independent sum counts, bounded convolution. |
| Balance | weighted-card-draw.mjs | Exact category-hit hypergeometric counts without replacement. |
| Balance | playtest-matchups.mjs | Side-normalized win/loss/draw rates, decisive Wilson intervals, sample warning. |
| Balance | resource-loop-audit.mjs | Bounded monotonic resource sequence witness, not a proof of absence. |
| Balance | paired-sensitivity.mjs | Paired-seed observed changes and standard error. |
| Mechanics | card-zones.mjs | Unique card custody, expected source position, authorization and capacity. |
| Mechanics | trigger-resolution.mjs | Ordered bounded causal event expansion, resumable pending queue. |
| Mechanics | phase-turn-order.mjs | Explicit actor/phase/round transitions and optimistic revision checks. |
| Assets | texture-atlas-layout.mjs | Deterministic padded shelf placement; no pixel baking. |
| Assets | bone-retarget-map.mjs | Explicit role mapping, parent compatibility and scale ratios; no skinning. |
| QA | pixel-regression.mjs | Equal-size decoded RGBA compare, tolerance, mask, bounds. |
| QA | save-mutation-fixtures.mjs | Isolated malformed synthetic JSON records; never real saves. |
| UI | adaptive-panel-layout.mjs | Priority vertical panel variant selection within safe insets. |
| UI | virtual-list-window.mjs | Prefix-sum index and binary-searched variable-height visible rows. |
| Narrative | mystery-evidence.mjs | Greedy truth-preserving evidence reveal and ambiguity report. |
| Narrative | dialogue-graph-audit.mjs | Reachable nodes, structural dead ends and no-ending traps. |
| Narrative | encounter-budget.mjs | Budgeted eligible unit composition with role diversity. |
| Audio | adaptive-audio-plan.mjs | Bar-aligned layer target and fade intentions. |
| Editor | inspector-fields.mjs | Explicit typed field metadata and revision-checked edit proposals. |
| Procedural design | mechanic-portfolio.mjs | Validity-filtered quality/diversity selection with family caps. |

## Adoption boundaries

Probability counts are exact decimal strings; displayed probabilities are
floored at 12 decimal places. No assumption about independent dice for
without-replacement draws. Matchup confidence intervals exclude draws;
half-draw score is reported separately and sample size is descriptive,
not proof of independence or fairness. Pair identical seeds when measuring
local parameter effects; variance and nonlinear interactions still matter.
Resource-loop search uses nonnegative integer resource vectors with monotonic
action availability and no caps, time, costs outside the vector, or rule state.
A witness is repeatable only under those assumptions; validate in actual game.
No witness in bounded search is not a proof of safety.

Card moves apply to copies of authoritative state only after authorization and
expected index checks. Do not infer visibility or draw rules from custody.
Trigger rules express event kinds only, not predicates/effects; consumers apply
game-specific effects, deduplicate published receipts and preserve resolved
history. Explicit depth limit suppresses further descendants; budget returns
remaining events, not automatic cancellation. Phase order uses supplied roster,
active flags and initiative; consumer freezes initiative per round and approves
every advance. Full gameplay remains in the consumer adapter.

Atlas coordinates are padded placements, not rendered textures or optimal
packing. Retarget maps require explicit semantic bone roles and report parent
compatibility; transform conversion, animation retargeting, inverse kinematics
and skinning are separate engine responsibilities. Pixel regression needs
actual decoded renders with identical camera/settings and explicit masks.
Save mutation is for synthetic fixtures; downstream schema and migration
validator decides rejection/recovery. Do not run this against personal saves.

UI panels use caller-ranked preferred variants and collapse low-priority
ones; no automatic layout rendering. Virtual lists require actual row heights;
rebuild index after measurements and preserve anchor externally. Dialogue
graph reachability depends on supplied enabled conditions; no guarantee of
stateful solvability. Mystery candidates/clues must be authored consistently.
Encounter budgets and candidate qualities are caller estimates, not balance
proofs. Use existing playtest runner to evaluate resulting designs.

Audio module produces mix targets, no audio generation, playback or licensed
music. Audio runtime owns beat clock, actual scheduling and sample assets.
Designer fields are explicit top-level values and revisioned proposals, not
arbitrary code execution or mutation; developer builds must gate edit authority
and commit through real rules. Portfolio selects already evaluated mechanics;
use content grammar and deterministic playtests for generation/evaluation.

## Validation

    node --test tests/game-development-workshop.test.mjs

Next batches: integrate playtesting strategies and optimizer, stateful rule
audits, procedural assets with actual render validation, engine-backed UI
and designer editors, deeper narrative and audio generation, and end-to-end
mechanic generation/evaluation. All initial kernels remain optional.
Excluded: multiplayer, localization, accessibility-specific tooling.
