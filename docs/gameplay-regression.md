# Deterministic gameplay regression

runGameplay(adapter, scenario, options) drives the existing ActionSession with either an explicit command script or a seeded command generator. Scenario supplies create(seed), done(state), commands(state) (legal choices only for generated trials). Selection RNG is independent of gameplay RNG. The runner checks preview immutability, commit status, illegal scripted action immutability, action invariants, per-step checkpoint/event hashes, and optional repeated JSON save/restore. Undo disabled in this harness; exercise undo separately with explicit tests. Returns complete/script_end/limit/failed, compact trace, seed, failing command and phase. Generated illegal actions fail rather than being skipped.

reproduceGameplay repeats a generated run with the same seed and compares every trace step, status and failure, not just final state. Supply the same scenario, adapter and step limit. Scripts may be replayed with runGameplay directly. Keep callbacks pure and define genuine game invariants; a harness cannot infer rules or validate an incorrect oracle. Full snapshots and trace accumulation are bounded by step count but not total bytes; use small fixtures and explicit step limits. This is command-level regression, not GUI input simulation, screenshot comparison, or native Godot testing.

    node --test tests/gameplay-regression.test.mjs
