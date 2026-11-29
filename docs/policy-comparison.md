# Comparative AI evaluation

comparePolicies runs two consumer-supplied trial adapters over identical seeds and settings. It reports completed paired samples, failed/limited exclusions, missing metrics, signed deltas, counts of increased/decreased/tied outcomes and sample quantiles. Direction of improvement is intentionally not assumed. Report completion rates and missing outcomes alongside differences; paired-complete results can be biased when failures differ. No significance or confidence claims are made.

A common seed alone does not guarantee the same world events if policies consume different numbers of random draws. Separate environmental and decision RNG streams or use precomputed event tapes where appropriate. The example fixture demonstrates explicit independent policy draws and tests utility-regret bounds over 256 paired seeds. The synthetic score is not a real game balance result. Prefer a mixture of legality, diversity, challenge, pacing, failure rates and runtime costs instead of maximizing wins.

    node examples/policy-comparison.mjs

A separate Godot rigid-body fixture drops a sphere onto a static plane with continuous collision enabled and verifies that it settles without tunneling. It is a smoke test of native rigid body behavior, not cross-device determinism or a custom physics engine.
