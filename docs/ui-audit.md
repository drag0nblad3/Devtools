# Responsive UI and safe-area audit

The UI tools are game-independent Godot 4.5 helpers. safe_layout.gd applies caller-supplied insets (left, top, right, bottom) to a Control under a full-size Control parent. Inputs must already be in the same logical content coordinate space as the UI; display-pixel safe areas cannot be blindly copied when stretch, window scaling or canvas transforms are active.

ui_audit.gd scans visible enabled BaseButtons and optionally other Controls marked devtools_target=true. Set false to exclude a target. Reports targets smaller than the supplied logical-unit minimum, targets outside the safe rect, clipping by Control ancestors, and overlap of targets in the same devtools_group. Separate groups can represent different modal layers. The default overlap threshold is 5% of the smaller target. The audit uses viewport-space axis-aligned bounds, so transformed/rotated controls and complex hit shapes require manual inspection. It does not establish accessibility, text readability, input routing, OS-specific insets or actual Android touch size. Use device tests and correct coordinate conversion for production.

    godot --headless --path godot-lab -s check_ui.gd
    xvfb-run -a -s "-screen 0 1280x800x24" godot --audio-driver Dummy --path godot-lab --rendering-method gl_compatibility -s ui_gallery.gd

The independent fixture exercises portrait, landscape with simulated cutout margins, tablet and desktop layouts. Headless tests include deliberately tiny, clipped, overlapping and outside-safe targets. The render fixture uses fixed-size SubViewports to capture PNGs and JSON audit reports. The simulated insets and logical target dimensions are test settings, not an assertion about a specific device model.
