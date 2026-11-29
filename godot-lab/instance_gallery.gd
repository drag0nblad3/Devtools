extends SceneTree
const Instances = preload("res://runtime/static_instances.gd")
const Probe = preload("res://scene_probe.gd")
const Diff = preload("res://image_diff.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	root.size = Vector2i(800, 800)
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
	light.rotation_degrees = Vector3(-50, -30, 0)
	light.light_energy = 1.4
	world.add_child(light)
	var camera := Camera3D.new()
	world.add_child(camera)
	camera.current = true
	var mesh := load("res://generated/weathered_column-0-lod0.obj") as Mesh
	if mesh == null:
		quit(1)
		return
	var material := StandardMaterial3D.new()
	material.albedo_color = Color("#a9ada1")
	var placements: Array[Transform3D] = []
	var rng := RandomNumberGenerator.new()
	rng.seed = 812
	for x: int in range(12):
		for z: int in range(12):
			var t := Transform3D(Basis(Vector3.UP, rng.randf_range(-PI, PI)), Vector3(x * 1.25, 0, z * 1.25))
			placements.append(t)
	var bounds: AABB = placements[0] * mesh.get_aabb()
	for t: Transform3D in placements:
		bounds = bounds.merge(t * mesh.get_aabb())
	Probe.fit(camera, bounds, Vector3(0.8, 0.9, 1.0))
	var images: Array[Image] = []
	var reports: Array[Dictionary] = []
	for mode: int in range(2):
		var group := Node3D.new() if mode == 0 else Instances.build(mesh, placements, material, 5.0)
		if group == null:
			quit(1)
			return
		if mode == 0:
			for t: Transform3D in placements:
				var node := MeshInstance3D.new()
				node.mesh = mesh
				node.material_override = material
				group.add_child(node)
				node.transform = t
		world.add_child(group)
		var metrics: Dictionary = await Probe.sample(self, 12, 40)
		metrics["visual_nodes"] = group.get_child_count()
		var actual_instances: int = 0
		var authored_triangles: int = 0
		for child: Node in group.get_children():
			if child is MultiMeshInstance3D:
				actual_instances += child.multimesh.instance_count
				authored_triangles += int(child.multimesh.mesh.get_faces().size() / 3.0) * child.multimesh.instance_count
			elif child is MeshInstance3D:
				actual_instances += 1
				authored_triangles += int(child.mesh.get_faces().size() / 3.0)
		metrics["instances"] = actual_instances
		metrics["authored_triangles"] = authored_triangles
		if actual_instances != placements.size():
			push_error("Instance count mismatch")
			quit(1)
			return
		reports.append(metrics)
		print("DEVTOOLS_INSTANCE_PROBE ", mode, " ", JSON.stringify(metrics))
		var image := root.get_texture().get_image()
		if image == null or image.is_empty() or image.save_png("res://shots/instances_%d.png" % mode) != OK:
			quit(1)
			return
		images.append(image)
		group.free()
	var diff := Diff.compare(images[0], images[1])
	print("DEVTOOLS_INSTANCE_DIFF ", JSON.stringify(diff))
	if diff.is_empty() or float(diff["changed_fraction"]) > 0.05 or float(reports[1]["draw_calls"]) >= float(reports[0]["draw_calls"]) or reports[0]["authored_triangles"] != reports[1]["authored_triangles"]:
		push_error("Instance rendering parity or draw-call reduction failed")
		quit(1)
		return
	var file := FileAccess.open("res://shots/instances_report.json", FileAccess.WRITE)
	if file == null:
		quit(1)
		return
	file.store_string(JSON.stringify({"individual": reports[0], "instanced": reports[1], "visual_diff": diff}, "  "))
	file.close()
	print("DEVTOOLS_INSTANCE_GALLERY_OK")
	quit(0)
