extends SceneTree
const Ramps = preload("res://runtime/ramp_geometry.gd")
func _initialize() -> void:
	call_deferred("_run")
func _run() -> void:
	var start := Vector3(2,1,3)
	var finish := Vector3(6,3,6)
	var p: Dictionary = Ramps.plan(start,finish,2.0,0.25,30.0)
	if p["status"] != "ready" or Ramps.plan(start,finish,2.0,0.25,10.0)["status"] != "too_steep" or Ramps.plan(start,start+Vector3.UP,2.0,0.25)["status"] != "invalid":
		quit(1)
		return
	var t: Transform3D = p["transform"]
	var size: Vector3 = p["size"]
	if (t*Vector3(0,size.y*0.5,-size.z*0.5)).distance_to(start) > 0.0001 or (t*Vector3(0,size.y*0.5,size.z*0.5)).distance_to(finish) > 0.0001:
		quit(1)
		return
	var node: Node3D = Ramps.build(start,finish,2.0,0.25,30.0)
	if node == null:
		quit(1)
		return
	root.add_child(node)
	await physics_frame
	await physics_frame
	var space: PhysicsDirectSpaceState3D = node.get_world_3d().direct_space_state
	var ok: bool = true
	for fraction: float in [0.25,0.5,0.75]:
		var surface: Vector3 = start.lerp(finish,fraction)
		var hit: Dictionary = space.intersect_ray(PhysicsRayQueryParameters3D.create(surface+Vector3.UP*2.0,surface-Vector3.UP*2.0))
		if hit.is_empty() or Vector3(hit["position"]).distance_to(surface) > 0.001 or Vector3(hit["normal"]).dot(t.basis.y) < 0.999:
			ok = false
			break
	node.free()
	if not ok:
		push_error("ramp collision surface mismatch")
		quit(1)
		return
	print("DEVTOOLS_RAMP_GEOMETRY_OK slope=",p["slope_degrees"])
	quit(0)
