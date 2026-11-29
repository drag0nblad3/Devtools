extends SceneTree
## Inspect material swatches, terrain with scatter, and original/simplified meshes.
const Probe = preload("res://scene_probe.gd")
const Instances = preload("res://runtime/static_instances.gd")
const Materials = preload("res://material_loader.gd")
const Loader = preload("res://assembly_loader.gd")
var world: Node3D
var camera: Camera3D
var output: String

func _initialize() -> void:
	call_deferred("_run")


func _run() -> void:
	root.size = Vector2i(1000, 1000)
	world = Node3D.new()
	root.add_child(world)
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color("#263039")
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.environment.ambient_light_color = Color.WHITE
	env.environment.ambient_light_energy = 0.7
	world.add_child(env)
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-50, -35, 0)
	light.light_energy = 1.8
	world.add_child(light)
	var fill := DirectionalLight3D.new()
	fill.rotation_degrees = Vector3(-20, 145, 0)
	fill.light_energy = 0.45
	world.add_child(fill)
	camera = Camera3D.new()
	world.add_child(camera)
	camera.current = true
	output = ProjectSettings.globalize_path("res://shots")
	DirAccess.make_dir_recursive_absolute(output)
	if not await _material_sheet() or not await _terrain_sheet() or not await _simplification():
		push_error("Portable asset gallery failed")
		quit(1)
		return
	print("DEVTOOLS_ASSET_GALLERY_OK")
	quit(0)


func _mesh(parent: Node3D, mesh: Mesh, material: Material, pos: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = mesh
	node.material_override = material
	parent.add_child(node)
	node.position = pos
	return node


func _shot(name: String) -> bool:
	for i: int in range(3):
		await process_frame
		await RenderingServer.frame_post_draw
	var image := root.get_texture().get_image()
	if image == null or image.is_empty():
		return false
	var corner := image.get_pixel(0, 0)
	var visible: int = 0
	for y: int in range(0, image.get_height(), 12):
		for x: int in range(0, image.get_width(), 12):
			if not image.get_pixel(x, y).is_equal_approx(corner):
				visible += 1
	return visible > 100 and image.save_png(output.path_join(name + ".png")) == OK


func _material_sheet() -> bool:
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://materials/materials.json"))
	if not data is Dictionary:
		return false
	var group := Node3D.new()
	world.add_child(group)
	var sphere := SphereMesh.new()
	sphere.radial_segments = 48
	sphere.rings = 24
	var i: int = 0
	for entry: Dictionary in data["materials"]:
		var mat: StandardMaterial3D = Materials.build("res://materials", entry)
		if mat == null:
			group.free()
			return false
		_mesh(group, sphere, mat, Vector3((i % 3 - 1) * 1.35, (0.5 - floori(i / 3.0)) * 1.45, 0))
		i += 1
	var inv := Probe.inventory(group)
	Probe.fit(camera, inv["bounds"], Vector3(0.0, 0.0, 1.0))
	var ok := await _shot("material_swatches")
	group.free()
	return ok


func _terrain_sheet() -> bool:
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://terrain/terrain.json"))
	var library: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://materials/materials.json"))
	if not data is Dictionary or not library is Dictionary:
		return false
	var ground: StandardMaterial3D
	for entry: Dictionary in library["materials"]:
		if entry["id"] == "soil":
			ground = Materials.build("res://materials", entry)
	if ground == null:
		return false
	var group := Node3D.new()
	world.add_child(group)
	var placements: Array[Transform3D] = []
	for entry: Dictionary in data["chunks"]:
		var mesh := load("res://terrain/" + str(entry["file"])) as Mesh
		if mesh == null:
			group.free()
			return false
		_mesh(group, mesh, ground)
		for p: Dictionary in entry["scatter"]:
			var scale_value: float = float(p["scale"]) * 0.5
			var basis := Basis(Vector3.UP, float(p["yaw"])).scaled(Vector3.ONE * scale_value)
			placements.append(Transform3D(basis, Loader.vector(p["at"])))
	var inv := Probe.inventory(group)
	var pebble := load("res://generated/weathered_column-0-lod2.obj") as Mesh
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#6f877d")
	var scatter: Node3D = Instances.build(pebble, placements, mat, 8.0)
	if scatter == null:
		group.free()
		return false
	group.add_child(scatter)
	Probe.fit(camera, inv["bounds"], Vector3(0.8, 0.9, 1.0))
	var ok := await _shot("terrain_scatter")
	group.free()
	return ok


func _simplification() -> bool:
	var group := Node3D.new()
	world.add_child(group)
	var before := load("res://simplified/original.obj") as Mesh
	var after := load("res://simplified/simplified.obj") as Mesh
	if before == null or after == null:
		group.free()
		return false
	var material := StandardMaterial3D.new()
	material.albedo_color = Color("#b9a78b")
	var width: float = before.get_aabb().size.x
	_mesh(group, before, material, Vector3(-width * 0.7, 0, 0))
	_mesh(group, after, material, Vector3(width * 0.7, 0, 0))
	var inv := Probe.inventory(group)
	Probe.fit(camera, inv["bounds"], Vector3(0.0, 0.35, 1.0))
	var ok := await _shot("mesh_simplification")
	group.free()
	return ok
