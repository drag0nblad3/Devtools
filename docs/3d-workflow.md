# 3D audit workflow

## Frostgame
From its checkout, import first. For a real-renderer cost sample on Linux, use:
    xvfb-run -a godot --rendering-method gl_compatibility --resolution 1280x720 -s tools/render_stats.gd -- 1 treasure_skirmish > render.log 2>&1

Keep logs separate by scenario and quality (0–2). Compare identical scenarios and quality settings. Existing baking is game-specific; do not replace it with a generic script before verifying scene ownership, animation pivots, static geometry and runtime fallback.

## BtechMobile
From its checkout, after importing:
    godot --headless -s tools/voxel_count_report.gd > voxels.log 2>&1

Validate the completion marker and counts. Do not transfer voxel coordinates between the two model pipelines without converting their pitch and coordinate conventions. Treat mechanical damage as game state, not voxel count. A later renderer probe should measure draw calls and triangles independently.

## Sporelike
Run check for generation smoke validation. Its CI screenshot tour runs a real renderer; capture with the consumer's documented command. Separate stage/creature/crowd/terrain cases. Keep crowd instancing and avatar LOD intact. No normalized render adapter yet.

## Measurement checklist
Record commit, engine, hardware, renderer, seed, viewport, scene, camera, quality, warmup and sample window. Compare with matching conditions. Inspect screenshots and gameplay for regressions before accepting reductions. On-device frame pacing and memory need separate measurement.
