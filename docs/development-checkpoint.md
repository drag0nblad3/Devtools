# Current development checkpoint

- Branch devtools/runtime-planning, PR #3; main baseline 5b9bf1de3a7d99bd2929fcbe5633eacc4d3266cd. Priorities: measured performance, physics, independent AI, practical adoption.
- Verified deeee2feb622b5e71e3c8f0c372f3dac32ca4eca both workflows passed. Optimized native two-way field crossover: all eight cases exact; 512x512 one source dense 1098.992 ms vs sparse 3.929 ms, 4096 sources dense 1110.896 ms vs sparse 6809.252 ms (shared CI).
- Added packed active field with finite arrays, active IDs and budgeted deferred cleanup, directional transport/walls, cancel/restore and parity fixtures. Three-way field benchmark rotates backend order. Memory tradeoff: about 25 bytes/cell plus active lists. Dense now has revisioned completed-state persistence too.
- Added atomic numeric worker phase submission and integrated 1000-entity pipeline; exact batch snapshot/capacity tests and dispatch crossover (128 small jobs, one/four workers). No speed claim yet.
- Fixed workflow insertion error at 9e4e2d3e8e20637b96017f419829b8265bfec412, native CI queued at creation of this checkpoint; Toolkit passed through 8a2d9db00180ce85a9e58e5c784629b8e3fdcc92. Added targeted shell-step placement guard and recorded optimized two-way reference.
- Next: verify corrected full native CI and three-way/dispatch results; resolve failures before expanding backend integration. Consider explicit state conversion only if benchmark justifies the packed backend; no automatic switching. Actual approved consumer workload profiling remains needed. No consumer changes, builds, releases or merge.
- History: development-history.md.

- Verified 4ecd782c66bda3fa24922c0199f6a36a1a875c97 both workflows passed; all three backends exact in eight cases and worker batch validated. Added explicit field conversion using existing validators. Verify CI.
