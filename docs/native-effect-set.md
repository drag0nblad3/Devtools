# Native effects and ordered modifiers

runtime/effect_set.gd is the Godot equivalent of the portable effect collection. configure(definitions,capacity), apply(id,duration=-1,source=""), remove(token), advance(monotonic_tick), evaluate(stat,base), triggers(event), checkpoint and restore_checkpoint. Duration -1 is indefinite, otherwise positive integer ticks; expiry occurs at the boundary. Stack policy is definition-wide per scope. Modifiers apply ascending priority/token/index; triggers return descriptors only. No implicit combat, status, cooldown or inventory rules. Caller owns actual trigger dispatch, deduplication, bounded recursion and action legality.

Definitions are normalized and included in the checkpoint for exact compatibility validation. Invalid restore does not replace the old state. Native and portable snapshots are not interchangeable. Use trusted definitions and small bounded collections; scans and sorting are synchronous. Tests cover stacking, refresh, replacement, expiration, trigger ordering and restore.

    godot --headless --path godot-lab -s check_effect_set.gd
