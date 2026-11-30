# Deterministic world chunks and streaming coordination

worldChunk maps finite coordinates to integer chunk coordinates (floor, including negative positions). chunkSeed hashes a world seed, integer cell and namespace to an independent 32-bit generation seed; generation order does not affect per-chunk seeds. Seed collisions are possible, not cryptographic identities. Use global coordinate sampling for cross-chunk geometry continuity and the existing terrain tools for actual mesh generation.

ChunkStream is an engine-independent residency planner with multiple observers, 2D (XY plane) or 3D Chebyshev radius, load/keep hysteresis, nearest-first load requests, bounded load/unload/cancellation counts, total logical residency cap and in-flight cap. Requests have unique tokens. The consuming loader creates content; complete publishes only a current successful request within keep range. Discard/dispose stale or canceled results. Logical unload is immediate; consumer must release associated resources, handle I/O failures, and count still-running canceled jobs in its own physical concurrency limit. Failed requests can be retried next update. Retained chunks within the hysteresis radius may exhaust capacity; capacityBlocked is explicit, choose an appropriate cap or lower keep radius. Missing counts desired chunks without an active request, not total unloaded world cells.

No actual asset loads, threads, disk cache, automatic scene attachment, persistence of modified chunks, or terrain generation. The caller owns those side effects and keeps generation deterministic. Use a consistent axis adapter for Godot XZ ground plane.

    node --test tests/chunk-stream.test.mjs
