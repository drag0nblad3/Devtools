extends SceneTree
const Pool = preload("res://runtime/effect_pool.gd")
const Probe = preload("res://scene_probe.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	root.size = Vector2i(800, 800)
	var world := Node3D.new()
	root.add_child(world)
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color("#18202c")
	world.add_child(env)
	var camera := Camera3D.new()
	world.add_child(camera)
	camera.current = true
	Probe.fit(camera, AABB(Vector3(-2, -1, -2), Vector3(4, 4, 4)), Vector3(0.6, 0.3, 1.0))
	var pool := Pool.new()
	world.add_child(pool)
	if not pool.setup(512):
		quit(1)
		return
	pool.burst(Vector3(-0.6, 0, 0), 180, 71, Color("#ffa94e"), 4.0, 0.8, 0.18)
	pool.burst(Vector3(0.6, 0.4, 0), 160, 72, Color("#69c9ee"), 3.6, 0.8, 0.15, Vector3(0, -2, 0))
	pool.advance(0.22)
	for i: int in range(4):
		await process_frame
		await RenderingServer.frame_post_draw
	var image := root.get_texture().get_image()
	var output := ProjectSettings.globalize_path("res://shots")
	DirAccess.make_dir_recursive_absolute(output)
	if image == null or image.is_empty():
		quit(1)
		return
	var distinct: int = 0
	var corner := image.get_pixel(0, 0)
	for y: int in range(0, image.get_height(), 4):
		for x: int in range(0, image.get_width(), 4):
			if not image.get_pixel(x, y).is_equal_approx(corner): distinct += 1
	if distinct < 20 or image.save_png(output.path_join("pooled_effects.png")) != OK:
		push_error("Blank effects image")
		quit(1)
		return
	print("DEVTOOLS_EFFECT_GALLERY_OK ", pool.active_count())
	quit(0)
