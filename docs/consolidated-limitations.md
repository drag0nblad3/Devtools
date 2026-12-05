# Consolidated systems: limitation reduction

Prior revision ecd54e8984f8214ad961f9943ed4f92e1d02697b passed all five workflows. This batch addresses specific limitations without claiming production-quality simulation.

- contact-step-controller: verified load feasibility before proposed release, explicit observed acquisition, bounded attempts/checks, safe retention on failed release. No autonomous grip discovery, joint torque limits, whole-body dynamics or proof of closed-loop gait.
- garment-self-contact: discrete triangle SAT with sorted sweep broad phase, coplanar support, optional welded seam IDs, bounded checks and hits. Shared-vertex faces are excluded deliberately (can miss folds involving adjacent faces). Returns potential intersections/touches, not penetration depth or continuous collision; budget/hit_limit are incomplete evidence. No automatic repair.
- sample-cue-mixer: single integer sample clock, looping phase alignment, equal-power per-sample crossfade, exact transition frames regardless of block boundaries. One pending cue, bounded copied PCM and explicit late-command refusal. Output clipping is counted; this is not device latency or hardware synchronization.
 
Direct standalone tests passed for triangle contacts and sample-block invariance. Full Node integration pending. Native realization and device harness follow. No consumer edits or builds.
