# Native agent persistence

LocalAgent.checkpoint returns a detached versioned Godot Variant dictionary at a planning boundary, including private observations in eviction order, configuration, RNG state, intention, remaining actions and outstanding receipt. Active sliced searches are deliberately not serialized; finish or cancel the search first. Restore into an agent with matching configuration using restore_checkpoint; invalid input leaves prior state unchanged. Use Variant binary encoding without object decoding (var_to_bytes/bytes_to_var), not generic JSON, which can lose 64-bit RNG precision. Consumer owns durable storage, integrity checking and coordination with external action execution. This is a component snapshot, not a full game save. Never expose private checkpoints to other agents.

    godot --headless --path godot-lab -s check_agent_checkpoint.gd
