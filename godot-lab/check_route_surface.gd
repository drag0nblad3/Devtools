extends SceneTree
const Surface = preload("res://runtime/route_surface.gd")
func _initialize() -> void:
	call_deferred("_run")
func _run() -> void:
	var file := FileAccess.open("res://route-surfaces.json",FileAccess.READ)
	if file == null:
		quit(1)
		return
	var data: Variant = JSON.parse_string(file.get_as_text())
	if not data is Dictionary:
		quit(1)
		return
	var junction: Node3D = Surface.build(data["junction"],null,true)
	var ribbon: Node3D = Surface.build(data["ribbon"],null,true)
	if junction == null or ribbon == null:
		push_error("route surface realization failed")
		quit(1)
		return
	if Surface.build({"vertices":[[0,0,0],[1,0,0],[0,0,1]],"faces":[[0,1,2]],"uv":[[0,0],[1,0],[0,1]]}) != null:
		push_error("accepted downward triangle")
		quit(1)
		return
	root.add_child(junction)
	root.add_child(ribbon)
	await physics_frame
	await physics_frame
	var space: PhysicsDirectSpaceState3D = junction.get_world_3d().direct_space_state
	for p: Vector3 in [Vector3(0,1,0),Vector3(2.9,1,0),Vector3(3.1,1.0+0.1/3.0,0),Vector3(6,2,0),Vector3(8,1.0+5.0/3.0,0)]:
		var hit: Dictionary = space.intersect_ray(PhysicsRayQueryParameters3D.create(p+Vector3.UP*4.0,p-Vector3.UP*4.0))
		if hit.is_empty() or Vector3(hit["position"]).distance_to(p)>0.001 or Vector3(hit["normal"]).y < 0.9:
			push_error("route raycast mismatch at "+str(p)+" hit "+str(hit))
			quit(1)
			return
	junction.free()
	ribbon.free()
	print("DEVTOOLS_ROUTE_SURFACE_OK")
	quit(0)
