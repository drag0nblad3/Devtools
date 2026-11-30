# Revision-aware development index

An optional extension of [efficient development](efficient-development.md).
The library takes explicit path/source records and produces compact reusable
metadata; the CLI scans a local Git checkout. No network, dependency install,
LLM calls, embeddings, code execution or consumer modifications.

    node bin/development-index.mjs build . /tmp/devtools-index.json
    node bin/development-index.mjs query /tmp/devtools-index.json "utility network power capacity" 6000
    node bin/development-index.mjs impact /tmp/devtools-index.json '["lib/utility-network.mjs","lib/actor-agenda.mjs"]'
    node bin/development-index.mjs audit /tmp/devtools-index.json

Output file must not exist; this is deliberate. Use a fresh path per revision
or explicitly remove an old generated index. Do not commit large index artifacts
or share them outside the trusted repository. Build records Git HEAD and dirty
flag and excludes untracked files, symlinks, sensitive-looking paths and large
files; these exclusions are heuristics, not secret-detection guarantees.
Index contains file names, symbol names/line locations, term metadata,
noncryptographic revision fingerprints and literal dependencies, not full source.
Treat output as private source-derived data. Review before sharing. The pure
library accepts a prior compatible index to reuse unchanged metadata records;
the CLI currently rebuilds on request rather than storing a persistent cache.

- Scope selection ranks path, symbol words and early comments/headings. Camel
  case is split. The index is lexical/symbol-aware rather than semantic embedding
  search or a compiler. The context packet gives public/internal symbol
  locations, file lengths and direct dependency candidates. Fetch only relevant
  definition ranges after selection; signatures and exact behavior must be
  checked against source. The character budget is not a tokenizer or usage
  measurement.
- Dependency graph detects literal relative JS imports and Godot resource
  paths, plus Markdown link/code path references. It does not resolve dynamic
  imports, generated code, every GDScript preload convention, aliases,
  implicit dependencies or arbitrary references. Unresolved paths may be
  outside the indexed scope. Test selection follows reverse dependencies;
  review docs mentioning impacted modules. Always run full regression for
  validated merges. Review dynamic/config changes and unknown paths manually.
- Architecture map groups files, source characters and indexed symbols by
  directory. Duplicate candidates are noncryptographic fingerprints of whole
  source normalized for whitespace/full-line comments, not semantic
  equivalence; verify actual code before any consolidation.
- The impact result includes an ordered inspection, targeted test, documentation
  review and full regression work plan. Combine with existing workflow.mjs
  task planner for independent prioritized batches and caller estimates.
- Documentation review is a hint, not proof of stale text; previous index can
  identify removed references. Use a human/agent review of actual contracts
  before updating docs. No automatic deletion or rewrite.

See [self audit](development-self-audit.md) for actual scoped execution.
Native Node tests and checkout smoke are registered in Toolkit tests.
