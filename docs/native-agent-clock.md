# Native due-time scheduling and population fixture

runtime/agent_clock.gd is a persistent indexed min-heap for native Godot callbacks. Add(id,due,interval,step), wake and cancel between runs. Run at monotonic integer simulation ticks with a callback-count budget. Tasks receive id, now, due and late_by; return a Dictionary with optional positive integer delay and bool done. Invalid receipts remove that task and report failure. GDScript runtime errors cannot be caught here; trusted callbacks must not throw script errors. Mutations/reentrant runs from a callback are rejected. Missed recurring activations are skipped, not accumulated. Equal due times use insertion/rescheduling order. No background threads, time-budget guarantee, or serialized closures.

The native headless check exercises 1,000 callbacks on staggered 10-tick cadences for 100 ticks, 10,000 activations and a peak of 100 callbacks/tick, plus cancellation, wakeup and invalid receipt. The Node fixture additionally exercises needs and weighted cooperative work, compares repeat hashes, and checks all 1,000 agents receive equal work. Comparing 100,000 naive polling checks with 10,000 actual scheduled activations illustrates reduced dispatch opportunities, not a runtime speed ratio (heap work and callback cost still exist). No mobile timing claim.

    godot --headless --path godot-lab -s check_agent_clock.gd
    node --test tests/scale-scheduler.test.mjs
