# Persistent fat-bound broadphase

PersistentBroadphase maintains a Spatial3D index of expanded AABBs and symmetric candidate adjacency. Moving within a previous expanded box updates the exact bounds without reindexing; leaving it rebuilds only that object's adjacency. Candidate overlap is conservative; pairs() filters exact current AABB overlap, including touching, and reports explicit check/pair limits. Stable string IDs, deterministic sorted output, explicit pair capacity. A rejected insertion or movement leaves old bounds and revision intact; caller must handle rejection, never assume the rejected move was indexed.

The margin trades candidate count for fewer reindex operations. Dense piles may exhaust pair capacity; choose a different broadphase or partition the workload. Pair enumeration still scans cached candidates and sorts adjacency; this is not narrowphase, swept collision, angular contact persistence, or a thread-safe physics engine. Use swept bounds or native physics for continuous collision. Regression checks a moving 300-object population across 60 updates against full sweep-and-prune; verifies more than 800 of 1,200 small updates reuse fat bounds. Operation counts, not timing claims.

    node --test tests/persistent-broadphase.test.mjs
