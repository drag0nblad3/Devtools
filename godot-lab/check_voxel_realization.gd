extends SceneTree
const Voxel = preload("res://runtime/voxel_realization.gd")
func _initialize() -> void:
	call_deferred("_run")
func _run() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	if args.size() != 1:
		quit(1)
		return
	var file := FileAccess.open(args[0],FileAccess.READ)
	if file == null:
		quit(1)
		return
	var data: Variant = JSON.parse_string(file.get_as_text())
	if not data is Dictionary:
		quit(1)
		return
	var node: Node3D = Voxel.build(data,{},true)
	if node == null:
		push_error("voxel realization failed")
		quit(1)
		return
	root.add_child(node)
	var instance: MeshInstance3D = node.get_child(0)
	if instance.mesh.get_surface_count() != 2:
		push_error("wrong material group count")
		node.free()
		quit(1)
		return
	await physics_frame
	await physics_frame
	var space: PhysicsDirectSpaceState3D = node.get_world_3d().direct_space_state
	for x: float in [0.5,1.5]:
		var hit: Dictionary = space.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(x,3,0.5),Vector3(x,-1,0.5)))
		if hit.is_empty() or absf(Vector3(hit["position"]).y-1.0) > 0.001 or Vector3(hit["normal"]).y < 0.99:
			push_error("voxel collision mismatch")
			node.free()
			quit(1)
			return
	node.free()
	print("DEVTOOLS_VOXEL_REALIZATION_OK")
	quit(0)
