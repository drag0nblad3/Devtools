extends SceneTree
const Surface = preload("res://runtime/advanced_skin_surface.gd")

func _initialize() -> void:
	call_deferred("_run")

func _capture() -> Image:
	for i: int in range(5):
		await process_frame
		await RenderingServer.frame_post_draw
	return root.get_texture().get_image()

func _run() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() != 2:
		_fail("fixture and output directory required"); return
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(args[0]))
	if not data is Dictionary or data.get("version") != 1:
		_fail("fixture schema"); return
	root.size = Vector2i(640,480)
	var vertices := PackedVector3Array()
	var normals := PackedVector3Array()
	var uvs := PackedVector2Array()
	for v: Array in data["vertices"]:
		vertices.append(Vector3(float(v[0]),float(v[1]),float(v[2])))
	for n: Array in data["normals"]:
		normals.append(Vector3(float(n[0]),float(n[1]),float(n[2])))
	for uv: Array in data["uvs"]:
		uvs.append(Vector2(float(uv[0]),float(uv[1])))
	var mesh: ArrayMesh = Surface.build(vertices,normals,PackedInt32Array(data["indices"]),PackedInt32Array(data["bones"]),PackedFloat32Array(data["weights"]),2,uvs)
	if mesh == null:
		_fail("surface build"); return
	var world := Node3D.new()
	root.add_child(world)
	var environment := WorldEnvironment.new()
	environment.environment = Environment.new()
	environment.environment.background_mode = Environment.BG_COLOR
	environment.environment.background_color = Color("#182536")
	environment.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.environment.ambient_light_color = Color.WHITE
	environment.environment.ambient_light_energy = 0.7
	world.add_child(environment)
	var light := DirectionalLight3D.new()
	world.add_child(light)
	light.rotation_degrees = Vector3(-35,-30,0)
	var camera := Camera3D.new()
	world.add_child(camera)
	camera.position = Vector3(1.5,1.0,3.0)
	camera.look_at(Vector3(0,0.55,0))
	camera.current = true
	var rig := Skeleton3D.new()
	world.add_child(rig)
	rig.add_bone("waist")
	rig.add_bone("chest")
	rig.set_bone_parent(1,0)
	rig.set_bone_rest(1,Transform3D(Basis.IDENTITY,Vector3(0,1.1,0)))
	rig.reset_bone_poses()
	var visual := MeshInstance3D.new()
	rig.add_child(visual)
	visual.mesh = mesh
	visual.skin = rig.create_skin_from_rest_transforms()
	visual.skeleton = NodePath("..")
	var material := StandardMaterial3D.new()
	material.albedo_color = Color("#c78942")
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	visual.material_override = material
	var rest: Image = await _capture()
	if rest == null or rest.is_empty() or rest.save_png(args[1].path_join("wearable-rest.png")) != OK:
		_fail("rest capture"); return
	rig.set_bone_pose_rotation(1,Quaternion(Vector3.BACK,0.65))
	var posed: Image = await _capture()
	if posed == null or posed.is_empty() or posed.get_size() != rest.get_size() or posed.save_png(args[1].path_join("wearable-posed.png")) != OK:
		_fail("pose capture"); return
	var changed: int = 0
	var colors: Dictionary = {}
	for y: int in range(0,rest.get_height(),2):
		for x: int in range(0,rest.get_width(),2):
			var a: Color = rest.get_pixel(x,y)
			var b: Color = posed.get_pixel(x,y)
			colors[a.to_rgba32()] = true
			if absf(a.r-b.r)+absf(a.g-b.g)+absf(a.b-b.b)>0.12:
				changed += 1
	if colors.size()<20 or changed<150:
		_fail("deformation not visible"); return
	print("DEVTOOLS_CONSOLIDATED_WEARABLE_RENDER_OK changed_sample_pixels=",changed)
	quit(0)

func _fail(message: String) -> void:
	push_error(message)
	quit(1)
