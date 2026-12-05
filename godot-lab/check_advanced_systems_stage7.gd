extends SceneTree
const Surface = preload("res://runtime/advanced_skin_surface.gd")
const Players = preload("res://runtime/advanced_music_players.gd")
const Mix = preload("res://runtime/audio_mix.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var vertices := PackedVector3Array([Vector3(0,0,0),Vector3(1,0,0),Vector3(0,1,0)])
	var normals := PackedVector3Array([Vector3.BACK,Vector3.BACK,Vector3.BACK])
	var indices := PackedInt32Array([0,1,2])
	var bones := PackedInt32Array([0,0,0,0,0,1,0,0,1,0,0,0])
	var weights := PackedFloat32Array([1,0,0,0,0.5,0.5,0,0,1,0,0,0])
	var mesh: ArrayMesh = Surface.build(vertices,normals,indices,bones,weights,2)
	if mesh == null or mesh.get_surface_count() != 1 or mesh.surface_get_arrays(0)[Mesh.ARRAY_BONES].size() != 12:
		_fail("skin surface")
		return
	var rig := Skeleton3D.new()
	root.add_child(rig)
	rig.add_bone("root")
	rig.add_bone("joint")
	rig.set_bone_parent(1,0)
	rig.set_bone_rest(1,Transform3D(Basis.IDENTITY,Vector3.UP))
	var view := MeshInstance3D.new()
	rig.add_child(view)
	view.mesh = mesh
	view.skin = rig.create_skin_from_rest_transforms()
	view.skeleton = NodePath("..")
	rig.set_bone_pose_rotation(1,Quaternion(Vector3.BACK,0.3))
	await process_frame
	if view.skin == null or view.skin.get_bind_count() != 2:
		_fail("skin binding")
		return
	var a := AudioStreamPlayer.new()
	var b := AudioStreamPlayer.new()
	root.add_child(a)
	root.add_child(b)
	var model := Mix.new()
	model.transition("a",0.0)
	model.advance(0.0)
	model.transition("b",2.0)
	var snapshot: Dictionary = model.advance(1.0)["mix"]
	if not Players.apply_mix(snapshot,{"a":a,"b":b}) or absf(a.volume_db-b.volume_db) > 0.001 or absf(a.volume_db-linear_to_db(sqrt(0.5))) > 0.001:
		_fail("music gain")
		return
	var before: float = a.volume_db
	if Players.apply_mix(snapshot,{"a":a}) or a.volume_db != before:
		_fail("invalid mix atomicity")
		return
	a.free()
	b.free()
	rig.free()
	print("DEVTOOLS_ADVANCED_STAGE7_OK skin=verified gain=verified")
	quit(0)

func _fail(message: String) -> void:
	push_error(message)
	quit(1)
