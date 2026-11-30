# Typed content registry

ContentRegistry accepts caller-defined named types and fields (string, finite number, safe integer, boolean, id, enum, object, list, ref, refs). All fields required unless explicitly optional. Extra fields rejected unless allowed. References point to a declared target type; full replacement indexes all records before resolving cross-type references, so ordering is irrelevant. One-hop aliases support stable old IDs after renames; cannot shadow active IDs or chain. Reference audit reports original and resolved IDs without rewriting content. No implicit asset lookup or game-specific schema.

replace(groups,{aliases,maxIssues}) validates the entire candidate, returns bounded issues plus total count, and publishes only if valid. Reads are detached; snapshot returns deterministically ordered groups, aliases and content hash. References are not required acyclic because many games have legitimate mutual references; consumer checks dependency DAGs where needed. Object fields allow arbitrary JSON-safe shape; use explicit fields and consumer validation for nested domain rules. Trusted data; no dynamic code execution or runtime file loading. Whole-registry validation is offline/load-boundary work.

    node --test tests/content-registry.test.mjs

## Command-line validation

    node bin/content-check.mjs examples/content-schema.json examples/content-records.json 100

Input files are plain JSON: schema array and content object with groups/optional aliases. Reports status, total/truncated issues, or stable content hash on success. Exit nonzero on validation or input failure. Each input is capped at 32 MiB. No generated source or writes; run in consumer CI before importing data. This is a deliberately small schema subset, not full JSON Schema or asset import validation.
