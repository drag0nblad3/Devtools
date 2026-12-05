# Advanced game systems — stage 8

Stage 7 at 2bdff69e9ae0967785e08ec0fb5eabd5afe75bbe passed all four CI workflows, including the skin and gain adapter checks.

| Module | Purpose |
|---|---|
| wearable-shell-geometry.mjs | Generate an open elliptical ring shell with clearance, seam UVs, outward normals and clockwise Godot triangle winding. |
| contact-motion-samples.mjs | Convert discrete contact plans into stance-locked and lifted smooth swing samples, including explicitly supplied free targets. |
| regional-life-ledger.mjs | World-level life event replay rejection, global identity uniqueness, retired IDs and exact resource delta receipt validation. |
| observed-motive-ranking.mjs | Rank actor-visible offers using authored motives, expected impacts and existing directed relationship values. |

Run node --test tests/advanced-game-systems-stage8.test.mjs. Direct standalone contracts passed in development isolate with JSON-only clone substitute; full Node/Godot CI pending. Tests also compose shell with joint weights, world ledger with real regional migration and life events, and relationship history with offer ranking.

The shell is an open surface, not a volumetric cloth solver, body generator, or collision proof. Units, body measurement rings, topology, material and bone selection are caller-authored. Radius expansion is not exact constant normal thickness. The contact sampler preserves unchanged anchors and outputs fractional ticks; its smoothstep/lift arc is illustrative, not a physics or IK solution. Caller must validate swept collisions, balance, contact feasibility and map fractional ticks to time. Samples between distinct anchors are unlocked; no contact support guarantee during swing. The world ledger assumes a trusted pure life adapter and atomic publication; retired IDs and receipts are bounded, and archival policy must retain uniqueness/replay semantics. This helper does not publish external resource ledgers. Motive ranking does not grant objectives, use secret observations, or infer personality; pass scores into consumer decisions or existing offer selection. Workshop PR #10 already includes body plans, limb mesh, skeleton export and support polygon tools; this batch intentionally does not duplicate them.

No consumer changes or merges.

## Generated wearable handoff

    node examples/advanced-wearable.mjs /tmp/advanced-wearable.json
    godot --headless --path godot-lab -s check_advanced_wearable.gd -- /tmp/advanced-wearable.json

Three elliptical rings, 24 segments, 75 vertices with duplicate UV seam, 96 triangles, and 300 packed bone influences. The existing native surface helper now accepts optional UVs. The fixture verifies actual mesh and skeleton binding, not rendered deformation quality, collision clearance or production clothing.

## Narrow adoption bundles

The separate advanced-adoption-profiles catalog uses the existing bundle and lock APIs; no second packaging implementation. It defines nine profiles: compiled-mechanics, regional-simulation, emergent-narrative, character-realization, contact-animation, game-interface, visual-style, adaptive-rendering, procedural-score.

    node --input-type=module -e 'import {planAdvancedProfile} from "./lib/advanced-adoption-profiles.mjs"; console.log(JSON.stringify(planAdvancedProfile(".","regional-simulation",{mode:"reference"}),null,2))'
    node --test tests/advanced-adoption-profiles.test.mjs

Use mode reference, native or both; some profiles intentionally have no native implementation. Roots include explicit callbacks' existing reference dependencies where appropriate. Native roots are supporting adapters, not complete native parity. The catalog deliberately lives apart from the shared adoption-profiles file to avoid conflict with workshop PR #10. Use actual consumer checkout and verified revision for lock and destination inspection; review external dependencies and caller-owned rules before staging. All declared roots checked against current Git tree; Node lock tests and native fixture still pending CI at commit.
