# Native moving spatial points and dependency jobs

runtime/spatial_points.gd is a Godot point (not AABB) index for moving objects, local sensing and neighbor candidates. Cells use integer 3D coordinates, insertion/removal updates membership, sphere queries check exact squared point distance, and returned IDs are sorted. Candidate and cell limits are explicit; range_limit or budget means no complete answer. Use a suitable cell size and restrict query extents. The 1,500-point fixture compares 80 moving-population queries to exhaustive ground truth and checks fewer than 12,000 candidate checks versus 120,000 brute-force point checks. The latter is an operation count, not measured speed.

DependencyJobs validates a directed acyclic graph before running any callback. Runnable jobs receive a bounded quantum round-robin; completion releases dependent jobs, failure blocks all descendants but leaves independent work runnable. Every call reports work used, and a separate callback cap handles zero-cost completions. Completion status means all jobs are terminal, not all succeeded; inspect report for failure/blocked states. Callbacks are trusted synchronous resumable jobs and can still block if incorrectly implemented. No threads, automatic resource locking, rollback of side effects, or serialization of closures. Useful for pipeline phases, content baking, AI updates and ordered simulations. Use existing worker APIs for actual background processing.

    node --test tests/dependency-jobs.test.mjs
    godot --headless --path godot-lab -s check_spatial_points.gd
