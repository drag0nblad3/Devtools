# Runtime primitives

Copy the small independent GDScript files from godot-lab/runtime/ into a Godot 4.5 project (or vendor a pinned toolkit revision).

- lod_policy.gd: chooses a discrete screen-space LOD with hysteresis to avoid flicker. Default example thresholds 120/45 projected pixels, not device-tuned values. Perspective diameter is an approximation using center distance and vertical FOV; supply correct camera depth and viewport settings.
- assembly_lod.gd: caches all generated part meshes at load time, swaps Mesh resources in place and preserves the joint tree, material overrides and poses. This uses more memory than streaming; preloading and update cadence are game-specific. It does not own animation or collision.
- motion_math.gd: solves a two-bone chain using a bend pole and clamps unreachable targets; returns joint/end positions, not node rotations. Also provides a simple looping stance/swing trajectory. Does not implement foot locking, terrain contact, gait coordination or skin deformation.
- scene_bake.gd: packs a standalone generated tree to a compressed user:// .scn and preserves child ownership/pivots. Refuses overwrite. It changes owner fields of the source tree; do not use on a live scene. Meshes referencing external imported resources still depend on them. It is a building block, not a CI export cache manager.

Validate with:

    godot --headless --path godot-lab -s check_runtime.gd

The fixture checks LOD hysteresis, pixel formulas, reachable/unreachable IK targets and bone lengths, gait continuity, in-place mesh switching, preserved pose and compressed scene round-trip. Run after generating the assembly example and importing. No existing game has been modified.
