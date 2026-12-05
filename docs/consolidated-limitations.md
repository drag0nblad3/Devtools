# Consolidated systems: limitation reduction

Prior revision ecd54e8984f8214ad961f9943ed4f92e1d02697b passed all five workflows. This batch addresses specific limitations without claiming production-quality simulation.

- contact-step-controller: verified load feasibility before proposed release, explicit observed acquisition, bounded attempts/checks, safe retention on failed release. No autonomous grip discovery, joint torque limits, whole-body dynamics or proof of closed-loop gait.
- garment-self-contact: discrete triangle SAT with sorted sweep broad phase, coplanar support, optional welded seam IDs, bounded checks and hits. Shared-vertex faces are excluded deliberately (can miss folds involving adjacent faces). Returns potential intersections/touches, not penetration depth or continuous collision; budget/hit_limit are incomplete evidence. No automatic repair.
- sample-cue-mixer: single integer sample clock, looping phase alignment, equal-power per-sample crossfade, exact transition frames regardless of block boundaries. One pending cue, bounded copied PCM and explicit late-command refusal. Output clipping is counted; this is not device latency or hardware synchronization.
 
Direct standalone tests passed for triangle contacts and sample-block invariance. Full Node integration pending. Native realization and device harness follow. No consumer edits or builds.

## Pose guard and native sample clock

guarded-garment-pose limits an interpolated candidate at the first observed failed sample using existing deformation quality and the new self-contact audit. Returns last validated pose on collision or budget stop, with explicit status. Discrete interpolation can miss tunneling between samples; safe opening required; no cloth pressure, friction or repair.

advanced_sample_music.gd mirrors the portable mixer using a single AudioStreamGeneratorPlayback. schedule uses absolute generated sample index, not update-loop time; pump reports rejected pushes, cursor and driver skips and rolls its state back on failed push. Consumer schedules ahead of already queued samples, sets the generator mix rate to match, owns buffering/driver and must respond to underruns. No hardware latency or external device synchronization claim. Native regression checks block partition invariance, sample boundary and actual generator buffer submission. It uses test PCM values, not audible music. Prior dual-player transport remains an alternative for independently authored streams; choose one, do not run both.

## Real-device benchmark

Run godot --path godot-lab res://benchmarks/device_benchmark.tscn -- --exit /absolute/report.json on desktop. For Android, open the independent Godot lab in Godot 4.5, set benchmarks/device_benchmark.tscn as main scene in a local checkout, configure Android export and use one-click deploy to a USB-debugging-enabled physical device. No consumer game is required. Run with same renderer, quality, orientation and device refresh settings; repeat cold and warm and note temperature/power conditions. Report saved to user://devtools-device-benchmark.json and printed as DEVTOOLS_DEVICE_BENCHMARK in Godot logs; extract using adb logcat -d and filter the marker (logcat may truncate long raw JSON, so prefer the report file; on a debuggable export use adb shell run-as <package> and inspect files). Fixed 640x360 offscreen viewport, 256 MultiMesh instances, 60 warmup and 240 measured frames, fixed camera path, 256 sample mixer CPU workload per frame. Frame timing includes presentation and vsync; draw count and mixer CPU time are separate. Record OS/model/GPU/renderer/engine, window and vsync. Desktop CI uses actual graphics context but software rendering; artifact name explicitly marks it not Android. No Android hardware accessible in this environment, no device result claimed and no APK exported. Device measurements require physical execution and are not comparable to desktop CI.

Contact admission fixture corrected after CI exposed accumulated deferred releases; return explicit capacity on too many confirmed contacts. Tests now replace alternate grips with nearby confirmed grips and require actual release admission. Latest CI pending.
