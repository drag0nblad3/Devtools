# Bounded causal simulation diagnostics

EventTrace is a world-side optional fixed-capacity ring of explicitly recorded JSON events. Every record gets a monotonic ID; attach a prior ID as a causal parent (single link), and tag kind, time and actor. Query by actor or kind with cursor pagination; trace backward from a selected event. Eviction and incomplete lineage are explicit. Lifetime kind counts are bounded by configured distinct-kind limit plus an overflow bucket. Payload size and depth are checked, but encoding an oversized payload still incurs input traversal work. Do not include secrets, private information or global hidden state in data shown to an agent. Keep diagnostic consumers separate from policy inputs. This is not a complete causal inference engine, persistent storage or full replay serializer. Use state fingerprints from simulation.mjs for deterministic replay.

    node --test tests/event-trace.test.mjs
