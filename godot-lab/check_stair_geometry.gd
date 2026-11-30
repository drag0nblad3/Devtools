extends SceneTree
const Stairs = preload("res://runtime/stair_geometry.gd")
const Clearance = preload("res://runtime/connector_clearance.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var start := Vector3(1,0,1)
	var finish := Vector3(5,1,4)
	var p: Dictionary = Stairs.plan(start,finish,1.2,0.25,0.3)
	if p["status"] != "ready" or p["steps"].size() != 4 or Stairs.plan(start,finish,1.2,0.25,2.0)["status"] != "too_short" or Stairs.plan(start,finish,1.2,0.1,0.2,2)["status"] != "budget":
		quit(1)
		return
	var stairs: Node3D = Stairs.build(start,finish,1.2,0.25,0.3)
	if stairs == null:
		quit(1)
		return
	root.add_child(stairs)
	await physics_frame
	await physics_frame
	var space: PhysicsDirectSpaceState3D = stairs.get_world_3d().direct_space_state
	var points := PackedVector3Array()
	for row: Dictionary in p["steps"]:
		points.append(row["surface"])
	var good: bool = Clearance.audit(space,points,0.15,1.0)["status"] == "clear" and Clearance.audit(space,points,0.15,1.0,1,2,0.03,1)["status"] == "budget"
	var off := PackedVector3Array([points[0]+Vector3.UP*0.5])
	good = good and Clearance.audit(space,off,0.15,1.0)["status"] == "unsupported"
	var blocker := StaticBody3D.new()
	blocker.collision_layer = 2
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.5,0.3,0.5)
	var collider := CollisionShape3D.new()
	collider.shape = shape
	blocker.add_child(collider)
	root.add_child(blocker)
	blocker.position = points[2]+Vector3.UP*0.8
	await physics_frame
	await physics_frame
	var blocked: Dictionary = Clearance.audit(space,points,0.15,1.0)
	good = good and blocked["status"] == "blocked" and blocked.get("index",-1) == 2
	blocker.free()
	stairs.free()
	if not good:
		push_error("stair surface or connector clearance mismatch: "+str(blocked))
		quit(1)
		return
	print("DEVTOOLS_STAIR_GEOMETRY_OK steps=4 headroom=verified")
	quit(0)
