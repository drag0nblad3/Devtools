# Deterministic simulation and replay

Use lib/simulation.mjs for game-independent headless trial orchestration. The adapter provides create(rng,seed), step(state,rng), done(state), metrics(state), and optional invariant(state) returning true or a failure message. Supply your own rules, state, AI policy, termination and metrics. State must be plain JSON; canonical hashes include RNG state and sort object keys. The RNG has explicit 32-bit state and unbiased bounded integers using rejection. It is not cryptographic. A seed identifies a 32-bit stream; batches reject duplicate stream seeds.

Each trial reports complete, limit or failed with seed/step and compact diagnostics. A step limit is not a loss or victory. Only completed trials contribute to metric summaries; inspect counts and per-metric sample sizes before comparing outcomes. Traces are optional and record every N steps plus final state; replayCheck reruns with identical settings and identifies first sampled divergence. Hashes are evidence for state equality, not a substitute for rule invariants. Callbacks must be deterministic and bounded; a step that never returns cannot be interrupted by the harness. Run trusted adapters only. No parallel execution, statistical significance tests, full game rules or automatic balance recommendations.

    node --test tests/simulation.test.mjs
    node examples/simulation.mjs

The fixture runs and replays 256 deterministic random walks; it exists solely to validate the harness. Use paired seeds and report failure/timeout rates, sample counts and tail metrics when comparing different game AI strategies.
