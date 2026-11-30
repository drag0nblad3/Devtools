# Composed procedural content pipeline

GenerationPipeline takes named/versioned trusted stage functions and explicit dependencies. Each stage receives a private seed derived from pipeline name and stage ID, its own configuration and detached declared dependency outputs. Topological order is deterministic; adding independent stages cannot perturb old stage streams. Every stage returns complete content or explicit failure, optional validation must pass before proceeding, and total serialized output bytes are capped. Receipt records stage version, seed, hash, bytes and dependency hashes; complete pack includes canonical identity and content hash. Changing generator implementation requires bumping its version; the toolkit cannot infer code identity. Output byte cap is checked after generation, not a preemptive memory or time guarantee. No disk cache, shell execution, implicit retries, automatic installation or partial publication.

Synthetic example integrates topology, room/corridor realization, occupancy regions, distance-constrained placement, finite-domain role assignment, prerequisite reachability and hierarchical record composition, then curates a diverse set of valid candidates. It is deliberately abstract, not a game scenario or balance oracle.

    node bin/procedural-example.mjs portfolio 17 /tmp/content-portfolio.json
    node bin/procedural-example.mjs single 123 /tmp/content.json

Output file is optional and exclusive-create. A single seed can fail; portfolio explicitly records failures. Reproduce selected candidate with its actual child seed, not the portfolio root seed. Use JSON-safe stage content and pass validated occupancy to the native geometry adapter. No consumer changes. See [constraint-content](constraint-content.md), [content-grammar](content-grammar.md), [room-realization](room-realization.md), [procedural-fields](procedural-fields.md) and [occupancy-geometry](occupancy-geometry.md).
