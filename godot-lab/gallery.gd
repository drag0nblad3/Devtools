extends SceneTree
## Real-renderer turntable: three LODs, four viewpoints, PNG artifacts.
const Loader = preload("res://assembly_loader.gd")

func _initialize() -> void:
	call_deferred("_run")


func _run() -> void:
	root.size = Vector2i(800, 800)
	var world := Node3D.new()
	root.add_child(world)
	var environment := WorldEnvironment.new()
	environment.environment = Environment.new()
	environment.environment.background_mode = Environment.BG_COLOR
	environment.environment.background_color = Color("#263039")
	environment.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.environment.ambient_light_color = Color.WHITE
	environment.environment.ambient_light_energy = 0.65
	world.add_child(environment)
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-45, -35, 0)
	light.light_energy = 1.6
	world.add_child(light)
	var camera := Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 2.8
	world.add_child(camera)
	camera.current = true
	var output := ProjectSettings.globalize_path("res://shots")
	DirAccess.make_dir_recursive_absolute(output)
	var total := 0
	for lod: int in range(3):
		var model: Node3D = Loader.build("res://assemblies/assembly.json", lod)
		if model == null:
			quit(1)
			return
		world.add_child(model)
		for angle: int in range(4):
			var theta := float(angle) * PI / 2.0 + PI / 4.0
			camera.position = Vector3(sin(theta) * 4.0, 2.5, cos(theta) * 4.0)
			camera.look_at(Vector3(0, 0.9, 0))
			await process_frame
			await RenderingServer.frame_post_draw
			var image := root.get_texture().get_image()
			if image == null or image.is_empty() or image.save_png(output.path_join("lod%d_view%d.png" % [lod, angle])) != OK:
				push_error("Gallery screenshot failed")
				quit(1)
				return
			total += 1
		model.free()
	print("DEVTOOLS_GALLERY_OK ", total)
	quit(0)
