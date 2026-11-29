# Revision-safe background routing

The Godot route_worker.gd helper runs one persistent native Thread with a semaphore and mutex-protected queues. All public methods are main-thread-only. Submit a copied cost snapshot and revision, poll drain() from the main loop, and apply results only if the consumer's current world revision and request ID still match. Set_revision clears queued and completed stale work and running searches check cancellation every 256 heap pops. Capacity counts pending, active and completed jobs: drain promptly. A negative submit ID means refused, not unreachable.

Speculative planning can submit a likely future route while another task executes. Invalidate the revision whenever relevant terrain, occupancy, movement costs, objectives or rules change. Revalidate against live game rules before committing a move. The worker handles only plain grid or directed graph data; never pass nodes or scene-tree callbacks. Explicit shutdown() is mandatory before releasing the worker or exiting; it cancels and joins, with bounded search chunks but potentially expensive grid initialization. No automatic cancellation of a single request at the same revision. One worker avoids oversubscribing mobile CPUs; tune capacity and snapshot size. This is genuine threaded execution, not a guarantee of speedup or no frame spikes.

The headless fixture checks stale result rejection, input snapshot isolation, exact path cost, capacity, and restart after shutdown. No consumer integration.

submit_graph accepts copied positions, source/destination edge indices and costs. Result kind identifies grid or graph. All jobs share the same revision and capacity; graph initialization may be expensive and the work budget counts heap pops, not individual outgoing edges.
