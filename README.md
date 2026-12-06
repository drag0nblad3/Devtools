# DevTools

Reusable game-development tooling: Node.js reference algorithms, Godot 4.5 runtime components, asset generation and validation. Designed for Android-oriented 3D games and independent simulation agents. No consumer game code, proprietary assets, rulebook text or signing credentials are bundled.

## Start here

| Goal | Guide |
|---|---|
| Find a reusable module | [Grouped tool index](docs/tool-index.md) |
| Choose between overlapping algorithms | [Choosing tools](docs/choosing-tools.md) |
| Adopt modules into an existing game | [Practical integration guide](docs/integration-guide.md), [executable profiles](docs/adoption-profiles.md) |
| Efficient AI-assisted development | [Efficient development](docs/efficient-development.md) |
| Independent visual codebase analysis | [Codebase Atlas](docs/codebase-atlas.md), [Studio](studio/index.html) |
| Validate graphics and performance | [3D workflow](docs/3d-workflow.md), [performance lab](docs/performance-lab.md) |
| Development assurance, playtesting and final tool selection | [Feature completion guide](docs/feature-completion.md) |
| Review historical toolkit priorities | [Broader roadmap](docs/roadmap.md) |
| Continue toolkit development | [Current checkpoint](docs/development-checkpoint.md) |

## Quick start

Requires Node.js 20+ and Godot 4.5-compatible executable for native validation. Run from a trusted toolkit checkout:

    node --test
    node bin/adopt.mjs list-all
    node bin/adoption-advisor.mjs ../SomeGame reference 'combat rules' 'performance'
    node bin/devtools.mjs plan Frostgame
    node bin/devtools.mjs check ../Frostgame
    node bin/devtools.mjs check ../BtechMobile
    node bin/devtools.mjs check ../Sporelike-

The consumer check imports classes, runs known tests and smoke checks, saves full logs in a temporary directory and stops on first failure including script errors with exit 0. It executes trusted game code and writes the Godot import cache. Linux user data is isolated using temporary XDG directories; use a disposable environment on other platforms. No APK export, push or release. Specify another Godot executable as the second argument if needed. Existing check adapters cover the three named projects; other games need their own documented tests.

## Architecture

- Portable algorithms: `lib/`, Node.js ES modules and deterministic reference implementations. Some use Node-specific APIs and cannot run directly in browsers or Godot.
- Native runtime: `godot-lab/runtime/`, explicit Godot scripts selected individually, no global autoload or required addon.
- Developer utilities: `bin/`, local inspection, validation and asset generation.
- Evidence: `tests/`, `godot-lab/check_*.gd`, `examples/` and GitHub Actions.

Adopt only the modules that solve a measured problem. Keep game rules, physics authority, perception permissions, scheduling policy, save format and UI in the consumer. Pin a toolkit revision; use the [bundle planner](docs/tool-bundle.md) and [tool lock](docs/replay-tool-lock.md) to review dependencies and detect drift. No implicit installation or overwrite. Operation counts and synthetic workloads are not device frame timings. Agent policies receive their own observations and authorized messages only.

Detailed module docs remain indexed. Read [AGENTS.md](AGENTS.md) before contributing. Historical stage notes: [development history](docs/development-history.md); the original chronological README is available in Git history.
