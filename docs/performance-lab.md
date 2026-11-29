# Real-renderer performance and visual parity lab

The scene probe (godot-lab/scene_probe.gd) inventories MeshInstance3D nodes, surface counts, authored triangles, distinct active materials and world AABB. It fits an orthographic camera to reference bounds. Frame sampling waits for actual rendered frames, discards 12 warm-up frames and reports 40-frame draw calls, render objects, render primitives and frame intervals (nearest-rank p50/p95/p99). These short software-renderer runs are smoke diagnostics, not statistically robust Android benchmarks. The inventory currently excludes MultiMesh, particles and GPU-generated geometry; monitors are whole viewport.

The district gallery renders unbatched and batched geometry in the same camera and lighting, rejects blank images and flags >5% changed pixels (any RGB channel differs by >12/255). It exports individual PNGs, a two-by-two contact sheet and JSON reports. This is a coarse regression guard, not visual-quality scoring. Use the images to inspect seams, openings and silhouettes. No performance claim should be made without measured data.

    xvfb-run -a -s "-screen 0 800x800x24" godot --audio-driver Dummy --path godot-lab --rendering-method gl_compatibility -s district_gallery.gd
    node bin/probe.mjs godot-lab/shots/gatehouse_individual.json godot-lab/shots/gatehouse_batched.json

Run after generating both district fixtures and importing. Compare only the same engine, hardware, scenario, seed, camera, viewport and renderer. The CLI rejects mismatched declared conditions, but cannot prove hardware/engine equivalence. Use longer captures and on-device runs for mobile performance decisions.
