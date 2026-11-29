---
name: godot-3d-audit
description: Validate a Godot 4.5 game, collect comparable 3D rendering and model metrics, and identify safe optimization candidates without changing gameplay.
---

Read the consumer project's agent guide and the toolkit docs/3d-workflow.md. Determine which renderer, scenario, quality level and capture command are supported. Record the baseline revision. Run the toolkit check command in a trusted checkout; report failures before optimizing. Use real renderer for graphics captures. Record the same seed/camera/resolution/device before and after. Use compare-render for supported render logs and voxels for catalog validation. Do not confuse voxels with triangles, draw counts with frame time, or rendering performance with AI performance. Recommend one measurable change at a time (batching, instancing, pre-baking, LOD, or fewer redundant nodes/materials). Re-run validation and report absolute and relative metrics, visual regressions and limitations. Do not export an APK or modify rules unless explicitly requested.
