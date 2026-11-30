# Native individual learning

runtime/individual_learning.gd implements bounded private contextual reward estimates, seeded epsilon-greedy choice over explicit legal actions, fixed learning rate, deterministic tie order and explicit reward/cancel receipts. Each learner owns its own RNG and memory. Updated entries move to the end of eviction order. Native PRNG is not intended to match portable JavaScript output. Checkpoints preserve exact native RNG state, eviction order, estimates and pending receipt; restore into an identically configured learner, using Variant binary encoding without objects. Invalid checkpoint leaves state unchanged. Caller owns actual rewards, observations and action legality. Learning is a contextual bandit, not a neural network or full world model, and repeated reward bias can drive undesirable behavior. Use paired trials and explicit constraints to tune.

    godot --headless --path godot-lab -s check_individual_learning.gd
