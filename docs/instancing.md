# Instancing and adaptive quality

static_instances.gd groups repeated opaque, static meshes into spatial X/Z chunks. Each chunk has a MultiMesh with local instance transforms and a conservative union AABB. It preserves per-placement orientation and positive scale. It does not create collision, update animated poses, or implement per-instance visibility; choose chunk size for culling and never use the batching helper for independently destructible objects unless the game explicitly manages their instance lifecycle.

quality_governor.gd recommends a visual quality tier after sustained frame pressure, using exponential smoothing, asymmetric recovery and a cooldown. Call update(frame_ms, elapsed_seconds, eligible) from the game; set eligible=false during loads/pauses/backgrounding. The default target is 30 FPS, not a device-specific benchmark. The caller owns quality settings and should never change gameplay rules, simulation speed or input behavior. Reset the governor when changing profiles.

The headless fixture validates world bounds, instance counts, transform restrictions and governor transitions. The real-renderer gallery compares 144 individual repeated meshes versus chunked MultiMeshes at identical camera, transforms and lighting. It measures draw calls and primitives and checks pixel parity. This fixture is not a crowd animation benchmark or Android device test.

    godot --headless --path godot-lab -s check_instances.gd
    xvfb-run -a -s "-screen 0 800x800x24" godot --audio-driver Dummy --path godot-lab --rendering-method gl_compatibility -s instance_gallery.gd

Generate and import example geometry first; create godot-lab/shots if running the gallery separately.

In the Godot 4.5.1 compatibility renderer on this runner, the primitive monitor reports mesh triangles per MultiMesh draw rather than multiplying by all instances. The fixture therefore verifies actual authored triangle totals and instance counts independently; it reports the engine monitor as-is. Do not interpret that counter difference as a reduction in rendered triangle geometry.
