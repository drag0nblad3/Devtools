# Typed content registry

ContentRegistry accepts caller-defined named types and fields (string, finite number, safe integer, boolean, id, enum, object, list, ref, refs). All fields required unless explicitly optional. Extra fields rejected unless allowed. References point to a declared target type; full replacement indexes all records before resolving cross-type references, so ordering is irrelevant. One-hop aliases support stable old IDs after renames; cannot shadow active IDs or chain. Reference audit reports original and resolved IDs without rewriting content. No implicit asset lookup or game-specific schema.

replace(groups,{aliases,maxIssues}) validates the entire candidate, returns bounded issues plus total count, and publishes only if valid. Reads are detached; snapshot returns deterministically ordered groups, aliases and content hash. References are not required acyclic because many games have legitimate mutual references; consumer checks dependency DAGs where needed. Object fields allow arbitrary JSON-safe shape; use explicit fields and consumer validation for nested domain rules. Trusted data; no dynamic code execution or runtime file loading. Whole-registry validation is offline/load-boundary work.

    node --test tests/content-registry.test.mjs
