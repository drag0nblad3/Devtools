# Native field crossover

    godot --headless --path godot-lab -s check_field_benchmark.gd

Compare native dense and sparse fields on 128x128 and 512x512 grids, each with 1, 16, 256 and 4096 seeded unit deposits, 12 steps, identical symmetric coefficients and no decay or walls. One warmup and three measured repeats; alternate execution order. Timing covers begin/advance and final atomic publication, excludes configuration, deposit, and oracle scans. Report raw microsecond samples, median, active cells and visits. Every repeat must reproduce its own field exactly; dense/sparse output agrees within 1e-9 and both conserve mass within 1e-6. The JS comparison is a separate implementation, not a prediction of Godot timing.

Run on representative hardware before selecting a field backend. Dense configuration and memory costs are omitted here, sparse directional fractions and dynamic walls are not compared. No automatic switch, pruning, or timing threshold. CI logs and retains measurements; shared runners do not establish mobile latency.
