# Read-only cross-project tool adoption planner

Use a pinned DevTools checkout. Select entry files from tool-index.md, then run:

    node bin/tool-bundle.mjs . - lib/local-agent.mjs godot-lab/runtime/local_agent.gd
    node bin/tool-bundle.mjs . ../SomeGame godot-lab/runtime/local_agent.gd godot-lab/runtime/agent_clock.gd

The planner follows literal local JavaScript imports/from/new URL references and Godot res:// runtime references, deduplicates transitive files, hashes their contents, and returns a compatible pack recipe. Godot destinations retain runtime/ paths so existing preloads resolve; JS retains lib/ layout. Optional destination inspection labels each file missing, identical or different without writing. Existing local changes are never overwritten. Use the existing pack tool with a reviewed recipe to create a separate verified bundle in a new directory, then integrate explicitly in the consumer. Paths and symlinks are checked. The scanner is heuristic, not a full parser, and may include references in comments or miss dynamic imports, aliases or other dependency patterns. Add explicit roots for missed references (especially dynamically loaded kernels), inspect external modules, and run consumer tests. No install, release or automatic compatibility guarantee.
