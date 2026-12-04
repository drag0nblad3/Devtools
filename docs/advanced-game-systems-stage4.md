# Advanced game systems — stage 4

Stage 3 at 0f925800bcf834ef1e768098fe92fc5af8124cd0 passed Toolkit and Geometry/Godot workflows. This stage adds nine portable modules and two composed examples.

| Area | Module | Contract |
|---|---|---|
| Rules | rule-intent-batch.mjs | Trusted handlers, authorization, copied state, invariant checks and all-or-none result. |
| Simulation | region-detail-transaction.mjs | Revisioned detail conversion preserving roster, pinned quantities and totals. |
| Narrative | objective-route-feasibility.mjs | Bounded shortest route on supplied capability edges. |
| Characters | character-socket-placement.mjs | Typed rigid quaternion/uniform-scale attachment transforms. |
| Animation | pose-clearance-audit.mjs | Sampled sphere/AABB clearance and permitted contact exceptions. |
| UI | character-sheet-rows.mjs | Typed view-only rows with stable IDs and collapsible sections. |
| Style | styled-asset-manifest.mjs | Bind selected parts to explicit mesh IDs and derived materials. |
| Rendering | detail-change-queue.mjs | Ready detail swaps, demotions first, revision checks and work cap. |
| Audio | note-synth-schedule.mjs | Convert tick events to existing synthEffect's bounded timed layers. |

## Examples and tests

    node --test tests/advanced-game-systems-stage4.test.mjs
    node --input-type=module -e 'import {runAdvancedRegionalCycle} from "./examples/advanced-regional-cycle.mjs"; console.log(runAdvancedRegionalCycle())'
    node --input-type=module -e 'import {renderAdvancedOriginalScore} from "./examples/advanced-original-score.mjs"; const x=renderAdvancedOriginalScore(); console.log({notes:x.notes.length,peak:x.sound.peak,frames:x.sound.samples.length})'

The regional fixture alternates attention across 12 regions of 40 individuals for 500 ticks under a 128-individual ceiling; test includes 12 additional 250-tick configurations. Fixed stock and roster, 12 pinned agents by default. Checks conservation, identity, count and budget at each step. Individual-record ticks versus full-detail ticks are counted workloads, not elapsed performance. No demographic or economic evolution; roster stays in memory and unpinned values are reconstructed.

Original score fixture composes seeded harmonic graph, exact voice-leading, note scheduling and existing mono PCM synth. Twelve original note events, 2.5 seconds at 24 kHz (60000 expected frames). No existing music or samples. No audio audition. Existing synth caps of 16 layers and 10 seconds remain; higher notes may exceed Nyquist and are validated by synth.

## Boundaries

Rule handlers and authorization are trusted synchronous side-effect-free callbacks, not external transactions; use existing ActionSession for publication/undo. No replay ledger or automatic effects dispatch. Region conversion assumes trusted allocation/aggregation adapters and caller atomic publication; no actual saved world IO. Route search uses authorized static graph only, no changing resources or hidden world state. Socket transforms assume a shared frame, positive uniform scale and normalized quaternion; no skinning, collision or engine instantiation. Sampled sphere clearance does not prove continuous motion safety. UI rows are view models, not widgets; consumer owns permitted values and revision changes. Asset manifests reference IDs rather than actual files; no mesh generation. Detail queue uses higher numeric level = more detail and estimated swap work, not GPU time or resident cost. Consumer rechecks readiness and revision. Synth schedule creates a bounded short score, not a streaming player.

Direct standalone checks passed using a JSON-only clone shim in the development isolate because native structuredClone is unavailable there. Node fixtures use real structuredClone and test region, audio and style composition. Full Node/Godot CI pending at commit. Next: native optional views, actual asset realization, persistent region saves, and integrated rules/objective demo. Workshop PR #10 untouched; no consumer edits or builds.
