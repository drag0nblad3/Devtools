# Native delayed events and exclusive reservations

runtime/event_agenda.gd is a native indexed heap for delayed primitive-data events with due ticks, descending priority and stable FIFO IDs. Cancel/reschedule by ID, drain bounded due work, and reject backward time. Payload is intentionally a bounded flat primitive dictionary, not an arbitrary Variant object. No automatic dispatch, threads or serialization of state yet.

runtime/resource_leases.gd composes the agenda to grant atomic exclusive bundles of resource IDs, owner/token checked renewal/release, and bounded expiry. Use advance to complete all due expirations at the simulation boundary before any other operations; expiry_pending is explicit. Claim failures do not disclose other owners. Inspect is a world-side privileged read, not automatically an agent observation. Caller owns actual resource availability, legality, access, quantities, spatial constraints and action execution. No central assignment, forced fairness, automatic save/restore or proof of physical clearance. Native and JS contracts have similar semantics but are not binary-compatible.

    godot --headless --path godot-lab -s check_event_leases.gd
