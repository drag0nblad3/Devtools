extends SceneTree
const Surface = preload("res://runtime/advanced_skin_surface.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() != 1:
		_fail("fixture path")
		return
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(args[0]))
	if not data is Dictionary or data.get("version") != 1:
		_fail("fixture schema")
		return
	var vertices := PackedVector3Array()
	var normals := PackedVector3Array()
	var uvs := PackedVector2Array()
	for v: Array in data["vertices"]:
		vertices.append(Vector3(float(v[0]),float(v[1]),float(v[2])))
	for n: Array in data["normals"]:
		normals.append(Vector3(float(n[0]),float(n[1]),float(n[2])))
	for uv: Array in data["uvs"]:
		uvs.append(Vector2(float(uv[0]),float(uv[1])))
	var indices := PackedInt32Array(data["indices"])
	var bones := PackedInt32Array(data["bones"])
	var weights := PackedFloat32Array(data["weights"])
	var mesh: ArrayMesh = Surface.build(vertices,normals,indices,bones,weights,2,uvs)
	if mesh == null or vertices.size() != 75 or indices.size() != 288 or mesh.get_surface_count() != 1:
		_fail("wearable geometry")
		return
	var arrays: Array = mesh.surface_get_arrays(0)
	if arrays[Mesh.ARRAY_TEX_UV].size() != 75 or arrays[Mesh.ARRAY_BONES].size() != 300:
		_fail("wearable surface arrays")
		return
	var rig := Skeleton3D.new()
	root.add_child(rig)
	rig.add_bone("waist")
	rig.add_bone("chest")
	rig.set_bone_parent(1,0)
	rig.set_bone_rest(1,Transform3D(Basis.IDENTITY,Vector3(0,1.1,0)))
	var visual := MeshInstance3D.new()
	rig.add_child(visual)
	visual.mesh = mesh
	visual.skin = rig.create_skin_from_rest_transforms()
	visual.skeleton = NodePath("..")
	rig.set_bone_pose_rotation(1,Quaternion(Vector3.BACK,0.2))
	await process_frame
	if visual.skin == null or visual.skin.get_bind_count() != 2 or not mesh.get_aabb().has_point(Vector3(0,0.5,0)):
		_fail("wearable binding")
		return
	rig.free()
	print("DEVTOOLS_ADVANCED_WEARABLE_OK vertices=75 triangles=96")
	quit(0)

func _fail(message: String) -> void:
	push_error(message)
	quit(1)
