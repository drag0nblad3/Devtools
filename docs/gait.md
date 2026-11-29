# Visual foot placement

runtime/gait_planner.gd is a world-space visual foot-lock planner for 2–32 appendages. The caller supplies desired grounded targets (e.g. projected rest feet at a predicted body transform), and the planner schedules the most displaced feet with bounded simultaneous swings. Stance feet stay fixed, swing trajectories interpolate to a locked landing target with vertical lift, and existing swings are never retargeted. Use motion_math.gd two_bone for joint positions, then map them to the model rig.

This does not raycast, enforce center-of-mass stability, select walkable terrain, coordinate named trot/gallop gaits, handle obstacle clearance, or guarantee reachability. The consumer must choose support count, landing points, limb reach and locomotion timing. Never apply visual feet to authoritative movement or collision. Large dt and rapid body motion can leave feet behind; resynchronize on teleports. Foot scheduling is frame-step dependent, unlike the individual fixed-target swing interpolation.

The fixture tests stance locking, limited concurrent swings, lift, landing at supplied terrain heights and two-bone target reach. No game-specific assumptions.
