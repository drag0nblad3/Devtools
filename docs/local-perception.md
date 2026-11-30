# Local sensing and explicit communication

The trusted world adapter calls sense (portable JS) or runtime/local_sensor.gd (Godot). Each observer gets its own position, view direction, range, field of view and bounded candidate scan. The native implementation raycasts against the supplied collision mask and respects excluded RIDs; the portable implementation accepts a caller-defined visibility predicate. Only the explicitly provided observable facts of visible candidates are returned. Never put hidden stats, intentions or unseen positions into the facts object. Pre-filter candidates with a spatial index for large worlds; a scan budget yields incomplete observations, not proof that absent entities do not exist. These are point sensors, not full volume visibility, hearing, camouflage or a security sandbox. Native rays originate at the supplied eye position and should exclude the observer body. Candidate target RIDs allow a target's own first collider to count as visible.

The portable ReportQueue delivers only explicitly addressed messages after a caller-selected delay and trust discount. It preserves the original observation time; no automatic sharing. The game must decide who can send to whom, whether a report is dropped, and what the recipient trusts. Deliver in monotonic simulation time; advance agents consistently. Capacity and delivery budgets are explicit. This is a local event queue, not networking or authenticated messaging.

The example shows an observer choosing to investigate, two uninformed agents holding, and only the explicitly told agent subsequently retreating according to its individual preferences. The third agent remains uninformed. Run:

    node examples/decentralized-agents.mjs
    godot --headless --path godot-lab -s check_local_sensor.gd
