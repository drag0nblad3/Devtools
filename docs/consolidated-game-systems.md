# Consolidated game systems

The integration branch joins workshop d2de45b62f3dd67c7f2376d48a2b1ee568ff6f64 and advanced systems 0966fe28c05d7778f74f523a5fe4e5991d47cbb8 with both parents retained. 322 + 90 changed paths, no overlapping changes, 1258 combined blobs verified. Individual CI passed; combined verification is independent.

## Integrated capabilities

| Module | Existing tools composed | Boundary |
|---|---|---|
| wearable-deformation-audit.mjs | shell, segment skin weights, CPU skin deformation | Rest fit and edge stretch diagnostic, not cloth/collision or rendered quality. |
| contact-ik-realization.mjs | static support polygon, two-bone pose | Bounded shift toward support centroid; explicit planar support patch or locked contacts. No wall-climb friction, dynamics, collision or runtime movement. |
| regional-estate-handoff.mjs | life ledger, migration, estate distribution | Death to household removal and separate estate custody. Caller resolves debts, heirs, and atomically credits distributions. No implied economic policy. |
| narrative-relationship-handoff.mjs | observed consequences, directed relationship history, motive ranking | Authorized relationship effects only, receipt deduplication. No hidden facts or quest granting. |
| adaptive-original-score.mjs | adaptive layer gain, motif arrangement, timeline renderer and synth | Offline original score with onset-sampled gain. Not continuous audio scheduling or playback; all ticks share arrangement origin. |

Run node --test tests/consolidated-integration.test.mjs. Use explicit consumer adapter authorization, expected revisions, and transaction boundaries. The combined source includes independent alternatives for skin weighting and objective tracking; use the segment-weight/deformation pair for this audit and the existing authoritative action/quest trackers according to consumer requirements. No claims of full native parity or Android performance. No consumer edits.

## Adoption and benchmarks

The existing nine advanced adoption profiles now include relevant workshop and integrated roots, preserving narrow dependency closures. Run:

    node --test tests/advanced-adoption-profiles.test.mjs tests/consolidated-adoption-benchmark.test.mjs
    node examples/consolidated-benchmark.mjs

The standalone fixture stages the actual contact-animation reference profile to a temporary consumer directory, verifies manifest and lock, then imports and runs the staged module. No consumer repository is touched.

The benchmark workflow records actual runner wall-clock samples, hardware/engine/configuration, deterministic hashes and workload metrics for wearable deformation, 200 contact/IK frames, 200 mixed-detail migrations, and adaptive original synthesis. One warmup, five repetitions. A synthetic clock is used only for unit-test assertions, not the measured artifact. Runner samples are not mobile/GPU timing and should not be compared across different hardware or software configurations as an optimization claim. No performance baseline is claimed until the artifact exists.

## Status and remaining gaps

The new integration PR #12 retains both prior histories and leaves PRs #10 and #11 intact; no changes to main. The combined original tree passed Toolkit and both advanced native workflows before integration additions; full latest CI and new benchmark artifact pending. Static support correction is not physical climbing or dynamically stable gait; multi-joint garment collision/deformation visual evaluation, actual adaptive playback, household employment policy and long-running world economy remain outstanding. Estate distributions require consumer atomic credit and policy; no silent resource creation.
