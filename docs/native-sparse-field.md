# Native sparse field

runtime/sparse_field.gd uses Vector3i keys for sparse nonzero values and barriers, six directional transfer fractions and uniform decay. Work slices visit only active source cells; readers see published state until completion. Capacity/overflow aborts without publishing; deposits, withdrawals and barrier changes are permitted only at boundaries. A full active-key list is captured at begin (not itself sliced), and checkpoint/total are full active scans. No pruning, no fluid pressure solver, no thread-safe shared mutation. Variant checkpoints preserve values, wall keys and insertion order; consumer owns storage and trusted decoding. Native checks compare against dense diffusion, verify conservation, capacity abort and a million-cell domain with 670 active source visits over ten steps versus 10 million dense visits; operation counts, not measured runtime.

    godot --headless --path godot-lab -s check_sparse_field.gd

The native transport loop precomputes enabled direction indices and the decay multiplier once per step, skips wall lookups when no barriers exist, and only checks new-key membership when destination capacity is reached. Transfer and accumulation order are unchanged. Added dynamic directional-mask, wall opening, full decay and sliced drift regression. Timing is remeasured by native-field-benchmark.md; no universal speed claim.
