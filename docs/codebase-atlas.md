# Codebase Atlas & Health Analyzer

An independent, read-only Dev Tools Studio application. It is not a game dependency and does not install or execute consumer code. The existing revision-aware development index remains the authoritative source extraction and impact engine; the atlas adds graph/health reports and a browser interface.

## Try it

From a trusted Devtools checkout with Node 20+:

    node studio/codebase-atlas/build.mjs /tmp/codebase-atlas.html

Open the resulting HTML file in a browser. It starts with a synthetic demonstration including a two-file dependency cycle, a 520-line module and a possible affected test. The file works offline for demo, local folder and index import. Browser policies may restrict local clipboard access or public GitHub requests from file://; serve the repository root over a local static HTTP server if necessary. The PR workflow also builds this file as a downloadable artifact; no website is published automatically.

For the full studio, serve the repository root and open /studio/. The static application needs no server-side service, database, API key, game installation, build framework or CDN. A future Pages deployment should publish the studio and its required shared modules together, not copy the studio folder alone.

## Real projects

- Public GitHub: enter owner/repository (or its GitHub URL). Anonymous requests resolve the default branch to a commit and read that commit's tree/raw source. No token entry, no write access. API limits, CORS, inaccessible files, and truncated trees can limit coverage.
- Local folder: choose a trusted source folder. All processing stays in the browser; no source upload. Folder-picker support varies by browser/device. Unlike the tracked CLI, this may include untracked files. Path/extension exclusions are heuristic, not secret detection.
- Import: build an index with `node bin/development-index.mjs build ../SomeGame /tmp/game-index.json`, then import the JSON. This is the recommended route for private, large or tracked-only checkouts. Browser input caps: 500 paths/10 MB/512 KiB per file for source collection, 100 MB for an existing JSON index. Reports retain revision/coverage metadata. No implicit persistence; export explicit snapshots.

## Workbench

Architecture bars compare indexed character volume and show file counts. Cross-directory links count resolved indexed code references, excluding docs/config. The worklist ranks by count of selected inspection flags (large file, fan-in, fan-out, cycle) and then line count; it is not a defect score. Thresholds default to 500/12/15 and are adjustable. The file explorer shows indexed symbols, immediate imports/importers, and the shared reverse-dependency impact candidate tests. Task queries use the existing bounded context selector. Baselines compare revision fingerprints and line counts, not semantic differences. Unresolved references and normalized duplicate candidates need human inspection.

## Limits and verification

Literal relative imports only; unique extensionless JS/TS paths resolve against indexed files. Ambiguous paths, aliases, dynamic references, general Python and non-default Godot roots can be incomplete. TSX/JSX are indexed but extraction is lexical, not a compiler. Neither unused code nor cyclomatic complexity is proven. Cycles are strongly connected components of the resolved indexed code graph; unknown edges may hide cycles. Absent paths in a partial or differently scoped index are not evidence of deletion. Fingerprints are noncryptographic. Never share source-derived index/report data without review. No automatic changes, code execution, publishing or refactoring.

Run `node --test tests/codebase-atlas.test.mjs` and `node --test`. The standalone bundle test checks JS syntax and wiring of trusted module source; CI attempts a real Chrome demo-startup smoke when Chrome is available; broader browser interaction and live public API behavior need manual verification. Next steps: stronger parser adapters, committed baseline scope identity, broader browser interaction coverage, and optional explicit Pages hosting.

## Maintenance planner

New indexes include versioned lexical source-health metadata. Long declaration-to-next-declaration spans (80 lines) or high decision-token counts (20) are inspection candidates, not measured function lengths or cyclomatic complexity. Comments and quoted text are approximately masked; language-specific syntax and nesting can distort counts. Partial clone candidates compare noncryptographic fingerprints of six consecutive substantive source lines (outer whitespace trimmed, full-line comments omitted); up to 256 unique windows per file. Inspect actual text before consolidation. Review batches prefer cycles and duplicates, then module size and coupling; edit targets are nonoverlapping, but affected files/tests can overlap. Old index JSON remains readable, but rebuild to get new signals. Reports include coverage and truncation information.

## Git change frequency

Export bounded history from a trusted checkout:

    node bin/atlas-history.mjs ../SomeGame /tmp/game-history.json 500

Import the resulting JSON in Recent change hotspots. It must match the exact commit of a clean tracked checkout index or an immutable public GitHub scan. The CLI counts each allowed source path at most once per non-merge commit in the most recent reachable commits; rename detection is disabled, so counts follow paths rather than logical file identities. No commit messages, authors or source contents are exported. The ranking is commit count multiplied by max(1, number of current size/coupling flags), not measured defect risk. Shallow history and partial source coverage limit conclusions. The output must not already exist.

## Comparing projects

Capture a summary snapshot after scanning each repository. The portfolio displays code file counts, line totals, flagged files per 100 code files and cyclic files. Compare thresholds and coverage before interpreting rates. The same known clean revision and label replaces its previous snapshot; unknown/dirty revisions are separate captures. Up to 100 snapshots per portfolio, newest first. Export/import JSON for persistence; nothing is stored automatically in browser storage. The project label and revision are still source-derived metadata. No source text, file paths or credentials are included in the portfolio.

## Architecture contracts and directory navigation

Use the directory explorer to expand one directory at a time. Child nodes show aggregate indexed code lines, flag counts and incoming/outgoing links across child boundaries. Internal links within one child are excluded from boundary counts. Click a file to inspect its dependencies.

Import a JSON policy (the workbench exports an example). Layers have unique IDs and literal repository-relative path prefixes; the longest matching component prefix wins. Rules specify a source layer, permitted destination layers and warning/error severity. Include the source layer itself if internal imports are permitted. Unclassified and unresolved edges are not treated as compliant. A violation is against the user-supplied policy, not an automatic judgment of architectural quality.

## Measured LCOV coverage

Supply a merged LCOV report, its exact 40-character commit SHA and optionally the absolute checkout path prefix. The importer does not run tests or claim the supplied SHA is independently certified. Reports must match a clean/immutable index revision. Line, branch and function totals are based on actual coverage counters or reported totals. Missing files are unknown, not zero. Duplicate source records and inconsistent totals are rejected; merge them with your coverage tool first. Only indexed source and CLI files contribute to aggregate coverage. Unmatched paths are reported. Coverage reports and their path metadata are sensitive; review before sharing.

## Worker assignments

Export Markdown from the maintenance planner. The assignment generator groups independent inspection targets into waves, separating jobs whose indexed reverse-dependency impact, tests or documentation overlap. Incomplete indexes, dirty/unknown revisions or truncated impacts force serial assignments. The wave count is a conservative heuristic, not a guarantee of conflict-free editing. Review source, repository instructions, shared configuration, active branches and integration requirements before assigning. No agents are launched and no code changes are performed by the tool.

### Optional CI architecture gate

    node bin/atlas-policy.mjs /tmp/game-index.json path/to/policy.json
    node bin/atlas-policy.mjs /tmp/game-index.json path/to/policy.json --strict-scope

The command prints a JSON report and exits 1 for error-severity violations (or strict-scope gaps), 2 for invalid inputs, and 0 otherwise. Strict scope also rejects unclassified files/edges, incomplete scans and unresolved indexed code references; it does not prove absence of undiscovered dynamic imports. No automatic policy is enabled in consumer games. Keep the policy in the consuming repository only after explicit adoption.

## Dependency adapters and structural matches

The index recognizes single-line Python imports (repository root, src root, and package-relative paths), Godot resources under the nearest indexed project.godot, relative literal load/preload paths, and TypeScript runtime-extension substitutions when unique. Multiple possible targets are not guessed. @/ and ~/ aliases remain explicit unresolved hints pending configuration-aware resolution. Dynamic imports, multiline Python imports, re-exports, external packages and runtime references remain incomplete; this is lexical analysis, not a compiler. A project.godot marker is indexed as configuration. The strict policy gate rejects unresolved hints as well as unresolved indexed references. This can include legitimate external Python imports; review before adopting strict mode.

Source-health metadata version 2 additionally fingerprints windows of six substantive lines after consistent identifier renaming, numeric generalization and approximate string/comment masking. Member names and operators are preserved. Only cross-file groups with distinct exact fingerprints are shown in the structural panel; these weaker candidates are not automatically added to refactor assignments. Older indexes remain readable but require rebuilding for these signals. Window counts and report sizes are bounded; absence of a match does not prove uniqueness.

## Prepared impact analysis

The reusable createDevelopmentAnalyzer(index) function prepares the reverse dependency graph once for an immutable index snapshot. Use the returned function for multiple impact queries; reconstruct after index changes. The one-off analyzeDevelopmentIndex interface remains available. Each query queues a path at most once. Maintenance plans, worker waves and file navigation reuse prepared graphs. Unresolved adapter hints make targeted test selection advisory. The synthetic benchmark compares results with the one-off interface over 3,000 files and 40 queries, reports graph preparation counts and elapsed times, and asserts identical results. Run:

    node examples/atlas-analysis-benchmark.mjs

Timing is machine/workload dependent; no runtime speedup is guaranteed. The Atlas CI workflow runs this benchmark without a fragile wall-clock threshold.

## Browser performance and repeat scans

Source collection uses at most six concurrent reads. The source index and initial health, maintenance and worker-wave reports run as separate disposable background workers when the browser permits module workers. Standalone HTML embeds the trusted worker implementation, requiring no separate worker files. Cancellation terminates the active worker and discards stale results. If worker startup is unavailable, a main-thread fallback is used; cancellation cannot interrupt its synchronous computation once started. The previous workspace remains visible while a new scan is prepared. Threshold adjustments, file navigation, and rendering still execute on the main thread. Worker computation is not a claim of lower total latency or memory use.

Public GitHub repeat scans reuse session-only text cached by immutable Git blob SHA, scoped to the most recently scanned repository, plus compatible index metadata. The collector still resolves a fresh commit/tree and re-evaluates graph dependencies against the current indexed set. The cache is capped by the source scan budget, can be cleared explicitly, and never caches local folder contents. It is not persisted or uploaded. The scan receipt counts cache hits, raw download attempts and reused metadata rows; failed downloads count as attempts. A new repository replaces the cache after successful collection; cancellation does not commit an unfinished collection. Cache clearing also invalidates pending cache writes.

Portfolio growth trends show captured line totals and comparable adjacent capture deltas (including flags per 100 files). New snapshots record capture time; legacy snapshots have unknown capture time. Trend order is user capture order, not verified Git ancestry. Deltas require the same label, thresholds, clean known revisions and complete indexed scopes; even these cannot establish identical scan scope. No automatic periodic scanning is enabled.
