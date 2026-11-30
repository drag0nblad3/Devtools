# Devtools development self-audit

Base tree inventoried at 4299756d2d0d0bbc76ac1ebff466570a4397f476:
298 library files, 136 test files, 170 documentation files, 76 native runtime
files, 32 CLI files and 39 examples. Complete recursive Git tree response
(not all source bodies retrieved).

At 2a7812d973ceb5e089fd0c598a28880267a60622 the new pure index was exercised
against 83 actual files, primarily the new files in PR #9 plus selected
existing documentation and dependencies. 313833 source characters analyzed.
Five new regression cases passed a direct JavaScript harness. Full checkout
indexing is wired into CI but not yet observed; scoped unresolved references
must not be interpreted as repository-wide broken links.

Query: utility network power capacity industrial investment. Metadata packet:
15 paths, 4130 JSON characters (under 6000). First entry
lib/utility-network.mjs (dispatchUtility), followed by utility-development
documentation, industrial-decisions documentation, industrial-chain and
utility-development examples, industrial-counterfactual, industrial-logistics,
industrial-work-planning, investment-scenarios, machine-capacity, utility-billing,
utility-outages, tool-index, industrial-throughput, and warehouse-capacity.
This is an observed reduction in supplied metadata characters, not measured
model tokens or proof that all source can be omitted.

Impact exercise: lib/utility-network.mjs and lib/actor-agenda.mjs.
Three selected tests:
- tests/industrial-decisions.test.mjs
- tests/utility-development-example.test.mjs
- tests/utility-development-kernels.test.mjs

Affected example: examples/utility-development.mjs; review docs/tool-index.md.
No duplicate candidates in this limited source set. 395 unresolved references
in scoped index, largely outside its coverage; not a full repository defect
count. No duplicate deletion or automated rewrite.

Prioritize next game-development stages: balance/exploit/difficulty analysis,
mechanics primitives, asset-production and QA diagnostics, responsive UI,
narrative/scenario grammars, audio, designer inspection, procedural mechanic
candidate generation. Exclude multiplayer, localization and accessibility-specific
tooling. Keep modules independent and use existing tools rather than duplicate
them. Future full checkout runs should generate revision-bound metadata outside
tracked source and use bounded query/impact packets to plan each batch.
