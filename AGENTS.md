# Devtools agent guide

- Read the consuming game's AGENTS.md/CLAUDE.md first; game constraints take precedence.
- Keep tooling engine-independent where possible and use Godot 4.5-compatible GDScript where necessary.
- No game-specific rules or proprietary assets here; never copy credentials, saves or rulebook text.
- Keep commands explicit, predictable, non-destructive and low-noise. Preserve raw logs; report concise JSON.
- Use real rendering for graphics validation; never equate software-rendered timing with Android device performance.
- Use fixed seed, camera, scenario, resolution, renderer and quality for comparisons. Distinguish visual cost from rules/AI time.
- Run node --test before proposing changes. For Godot code, add real engine smoke tests.
- No game builds or publishing unless requested. Use a PR; do not modify consumer games as a side effect.

- For nontrivial work use skills/efficient-development/SKILL.md; preserve concise revision-bound checkpoints, inspect scoped context, benchmark first, and summarize failures rather than replaying full logs.

- Start with docs/tool-index.md to select only relevant tool documentation. Use bin/development-index.mjs for revision-bound symbol/dependency context and targeted tests on a local checkout; do not mistake heuristic impact analysis for full regression. Keep game-specific rules in the consumer adapter; use reproducible seeds and invariants for simulations.

- For adoption read docs/integration-guide.md and docs/choosing-tools.md. Keep README/checkpoint concise, archive superseded notes. Prefer one authoritative implementation per responsibility; retain reference oracles.

- Current roadmap explicitly excludes multiplayer, localization and accessibility-specific tooling. Keep remaining foundations game-agnostic, optional and consumer-rule-driven; do not implement excluded areas unless scope changes.

- Keep tools modular: narrow public interfaces, explicit inputs/outputs and ownership, no implicit global state or mandatory monolithic framework. Prefer independent modules, minimal dependency closure, optional composition examples and separate adoption roots; document dependency and lifecycle contracts.
