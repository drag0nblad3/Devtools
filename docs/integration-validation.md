# Integration evidence and regression checklist

Keep an evidence record per subsystem: pinned source SHA, consumer base/head, exact test commands, expected invariants, before/after results, unresolved failures, rollback path.

For AI, pair seeds and record legal-action checks, failure/timeout counts, goal diversity and meaningful quality measures. Do not optimize solely for perfect play. For simulation, compare resource conservation, event ordering, replay hashes and saved-state continuation. A hash mismatch localizes a divergence, not necessarily a bug; use [replay diagnostics](replay-tool-lock.md). For pathfinding, compare to exact Dijkstra and verify real movement rules. For rendering, follow [3D workflow](3d-workflow.md) with identical camera, quality, renderer, hardware, warmup and sample windows. Measure CPU and rendering separately; screenshots check visual regressions.

For Frostgame-like tactical games: start with shared navigation snapshots, background routes and traversal checks; retain actual turn/rule validation. For BtechMobile-like mechanical systems: keep damage and structural rules authoritative; use geometry and physics references for predictions, never assume voxel counts equal damage. For Sporelike-like procedural ecosystems or Antfarm-like local populations: begin with private minds, scheduler, fields and needs; prototype on small populations before scaling. These are recommendations, not a current audit of those repositories.

Release gate: consumer tests pass; targeted upstream tests pass; no native parser/script errors; full CI passed at exact candidate head; dependency drift reviewed; device results distinguished from synthetic fixtures; save migration or rejection documented; no accidental credentials or builds. Do not merge or release solely because a benchmark improved.

For consumer-defined headless scene assertions, use the [project-neutral scene regression runner](scene-regression.md), rather than adding game-specific test commands to the toolkit.
