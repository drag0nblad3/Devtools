# Consolidated systems: limitation reduction

Prior revision ecd54e8984f8214ad961f9943ed4f92e1d02697b passed all five workflows. This batch addresses specific limitations without claiming production-quality simulation.

- contact-step-controller: verified load feasibility before proposed release, explicit observed acquisition, bounded attempts/checks, safe retention on failed release. No autonomous grip discovery, joint torque limits, whole-body dynamics or proof of closed-loop gait.
- garment-self-contact: discrete triangle SAT with sorted sweep broad phase, coplanar support, optional welded seam IDs, bounded checks and hits. Shared-vertex faces are excluded deliberately (can miss folds involving adjacent faces). Returns potential intersections/touches, not penetration depth or continuous collision; budget/hit_limit are incomplete evidence. No automatic repair.
- sample-cue-mixer: single integer sample clock, looping phase alignment, equal-power per-sample crossfade, exact transition frames regardless of block boundaries. One pending cue, bounded copied PCM and explicit late-command refusal. Output clipping is counted; this is not device latency or hardware synchronization.
 
Direct standalone tests passed for triangle contacts and sample-block invariance. Full Node integration pending. Native realization and device harness follow. No consumer edits or builds.

## Pose guard and native sample clock

guarded-garment-pose limits an interpolated candidate at the first observed failed sample using existing deformation quality and the new self-contact audit. Returns last validated pose on collision or budget stop, with explicit status. Discrete interpolation can miss tunneling between samples; safe opening required; no cloth pressure, friction or repair.

advanced_sample_music.gd mirrors the portable mixer using a single AudioStreamGeneratorPlayback. schedule uses absolute generated sample index, not update-loop time; pump reports rejected pushes, cursor and driver skips and rolls its state back on failed push. Consumer schedules ahead of already queued samples, sets the generator mix rate to match, owns buffering/driver and must respond to underruns. No hardware latency or external device synchronization claim. Native regression checks block partition invariance, sample boundary and actual generator buffer submission. It uses test PCM values, not audible music. Prior dual-player transport remains an alternative for independently authored streams; choose one, do not run both.
