# Native individual needs

runtime/needs.gd implements independent continuous bounded meters with constant signed rates, explicit simultaneous endpoint effects, urgency hysteresis and normalized deficit. Configure a unique per-agent meter schema. advance(now,effects) validates every effect and candidate before committing, uses monotonic simulation time, and emits only endpoint urgency changes. Duplicate effects sum. No substep crossing detection or implicit physiological model; split at rate changes or significant events. Versioned Variant snapshots preserve time and hysteresis; invalid restores do not publish. Consumer owns storage, units, resource effects and actual decisions. Keep authoritative meters private to the individual except for explicit observations.

    godot --headless --path godot-lab -s check_needs.gd
