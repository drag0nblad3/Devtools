# Player input and presentation integration

Use the player-presentation adoption profile for native gesture tracking, input ownership, orbit camera, safe layout and visual playback, or select individual roots.

    node bin/adopt.mjs plan . player-presentation both ../SomeGame "$(git rev-parse HEAD)"
    node bin/adoption-smoke.mjs . player-presentation

The InputRouter is an optional adapter for native InputEventScreenTouch/ScreenDrag and left mouse input. At one event boundary, select the actual owner using the consumer UI hit test and modal state, call route(event,owner,monotonic_ms,logical_scale), and route the returned tagged events only to their matching owners. Handle cancellation for the previous owner even after a modal change; never deliver it as a new tap. If handled, call viewport.set_input_as_handled() at the appropriate event stage. Godot GUI and InputMap remain the authority for control focus, hit testing and keyboard/controller mappings; don't run two pointer dispatch systems. Call advance once per frame for holds, cancel on interruption/focus loss/orientation change. Call ownership.back() from Android back notification or mapped cancel input; apply UI close/delegate receipt. Do not auto-close game scenes on a consumed back action.

Use logical viewport coordinates consistently (scale input if necessary), and apply safe_layout only to UI content. Camera delta units/sensitivity are consumer choices. Convert drag to orbit or pan according to the active tool, pinch scale to zoom, and use external collision query results for actual camera clearance. Optional collision_pose uses the shared physics sphere cast during synchronized physics, with explicit overlap failure and exclusions; apply the returned clearance to the camera only. Call advance and apply_to from the presentation loop, not simulation.

Commit rules first, then enqueue permitted presentation receipts. Queue finishes or skips must not commit new game actions or reveal hidden data. Clear queue and active tweens on scene exit. Consumer controls blocking/allowing additional commands during playback.

The headless standalone scene fixture instantiates Camera3D, routes synthetic native events, verifies modal change cancellation and release suppression, validates logical portrait/landscape insets and exercises pause/skip with unchanged authoritative state. It does not prove OS touch delivery, real GUI hit testing, device notch mappings or visual quality; test on a device and real scenes before adoption.

Unexpected owner changes within an unchanged modal generation cancel accepted pointer sequences on move/release rather than leave a pending hold. Caller still owns actual GUI event routing; the adapter consumes pointer events it receives, including rejected ones.
