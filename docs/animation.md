# Portable animation clips

    node bin/animation.mjs examples/animations.json godot-lab/animations
    godot --headless --path godot-lab -s check_animation.gd

Clips contain named relative Node3D paths and separate local position (3-vector) or rotation (xyzw quaternion) tracks. Each track spans 0 to duration, has strictly increasing times, and looping tracks must close at the endpoints. Quaternions normalize and align signs for shortest-path interpolation. The Node library samples positions linearly and rotations by slerp; blends matching pose channels and enumerates timed event markers over forward absolute-time intervals, including loop crossings. Event window semantics are (from,to]; time-zero markers need explicit initial handling. Markers are data, not method calls.

The Godot adapter builds native Animation resources from validated data; it does not retarget skeletons, automatically blend gameplay states, apply root motion or dispatch events. Target model paths must exist. The fixture compares Godot AnimationPlayer poses against the offline sampler at eight time points across an idle loop and a gesture. It uses original demo-model geometry; production models can provide their own paths, rest transforms and clips.
