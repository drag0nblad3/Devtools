extends SceneTree
const Loader = preload("res://district_loader.gd")
const Probe = preload("res://scene_probe.gd")
const Diff = preload("res://image_diff.gd")
const SIZE := 800
const WARMUP := 12
const SAMPLES := 40

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	root.size = Vector2i(SIZE, SIZE)
	var world := Node3D.new()
	root.add_child(world)
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color("#263039")
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.environment.ambient_light_color = Color.WHITE
	env.environment.ambient_light_energy = 0.65
	world.add_child(env)
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-45, -35, 0)
	light.light_energy = 1.6
	world.add_child(light)
	var camera := Camera3D.new()
	world.add_child(camera)
	camera.current = true
	var output := ProjectSettings.globalize_path("res://shots")
	DirAccess.make_dir_recursive_absolute(output)
	var sheet := Image.create_empty(SIZE * 2, SIZE * 2, false, Image.FORMAT_RGBA8)
	var row: int = 0
	for type: String in ["gatehouse", "roofed_hall"]:
		var before: Image
		var before_bounds := AABB()
		for mode: int in range(2):
			var label := "individual" if mode == 0 else "batched"
			var model: Node3D = Loader.build("res://districts/" + type + "/district.json", mode == 1)
			if model == null:
				quit(1)
				return
			world.add_child(model)
			var metrics := Probe.inventory(model)
			var bounds: AABB = metrics["bounds"]
			metrics.erase("bounds")
			if mode == 0:
				before_bounds = bounds
			Probe.fit(camera, before_bounds, Vector3(0.8, 0.55, 1.0))
			var measured: Dictionary = await Probe.sample(self, WARMUP, SAMPLES)
			metrics.merge(measured)
			var report := {"case": type, "renderer": "gl_compatibility", "width": SIZE, "height": SIZE, "seed": 7, "camera": "fit-reference-bounds-0.8-0.55-1", "samples": SAMPLES, "warmup": WARMUP, "mode": label, "metrics": metrics}
			var file := FileAccess.open(output.path_join(type + "_" + label + ".json"), FileAccess.WRITE)
			if file == null:
				quit(1)
				return
			file.store_string(JSON.stringify(report, "  "))
			file.close()
			var image := root.get_texture().get_image()
			if image == null or image.is_empty() or image.get_size() != Vector2i(SIZE, SIZE):
				push_error("Invalid capture")
				quit(1)
				return
			image.convert(Image.FORMAT_RGBA8)
			# Fail blank renders by checking against the corner color.
			var corner := image.get_pixel(0, 0)
			var visible: int = 0
			for y: int in range(0, SIZE, 8):
				for x: int in range(0, SIZE, 8):
					if not image.get_pixel(x, y).is_equal_approx(corner):
						visible += 1
			if visible < 50 or image.save_png(output.path_join(type + "_" + label + ".png")) != OK:
				push_error("Blank or failed capture")
				quit(1)
				return
			sheet.blit_rect(image, Rect2i(0, 0, SIZE, SIZE), Vector2i(mode * SIZE, row * SIZE))
			if mode == 0:
				before = image
			else:
				var diff := Diff.compare(before, image)
				print("DEVTOOLS_VISUAL_DIFF ", type, " ", JSON.stringify(diff))
				if diff.is_empty() or float(diff["changed_fraction"]) > 0.05:
					push_error("Static batch visual parity exceeded 5%")
					quit(1)
					return
			print("DEVTOOLS_PROBE ", JSON.stringify(report))
			model.free()
		row += 1
	if sheet.save_png(output.path_join("district_contact_sheet.png")) != OK:
		quit(1)
		return
	print("DEVTOOLS_DISTRICT_GALLERY_OK")
	quit(0)
