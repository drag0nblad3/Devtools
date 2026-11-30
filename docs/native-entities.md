# Native packed entities and incremental dirty tracking

runtime/entity_table.gd stores numeric components in one preallocated PackedFloat64Array with column offsets, packed masks and stable int64 IDs. Configure once; create/remove use dense rows with swap removal. Query by required/excluded names using bounded cursor scans and a revision check. Missing components return null, distinct from zero. write_batch validates all IDs and patches before committing one revision. IDs are not reused; indices are not persistent. No concurrent access, scene nodes, automatic ECS scheduling or arbitrary component types. Native headless fixture uses 10,000 entities, bounded 137-row queries and validates stale revisions, row swaps and atomic writes. This is correctness and workload coverage, not a measured device speedup.

ChangeJournal coalesces recently dirty record IDs for independent readers with revision cursors. Use IDs to fetch current authoritative values (including tombstones in the consumer). On eviction, old cursors explicitly require a full rescan. Capacity is distinct IDs; even a single oversized batch may force rescan. It is not a historical event log or replication protocol; use StateDelta for transaction history. Consumer must mark every relevant mutation and synchronize reads to its update boundary.

    node --test tests/change-journal.test.mjs
    godot --headless --path godot-lab -s check_entity_table.gd
