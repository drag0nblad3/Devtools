extends SceneTree
const Probe = preload("res://runtime/traversal_probe.gd")

func _initialize() -> void:
	call_deferred("_run")

func box(parent: Node3D, at: Vector3, size: Vector3, layer: int) -> StaticBody3D:
	var body := StaticBody3D.new()
	body.collision_layer = layer
	var shape := BoxShape3D.new()
	shape.size = size
	var collider := CollisionShape3D.new()
	collider.shape = shape
	body.add_child(collider)
	parent.add_child(body)
	body.position = at
	return body

func _run() -> void:
	var world := Node3D.new()
	root.add_child(world)
	box(world, Vector3(0,-0.5,0), Vector3(10,1,6),1)
	var obstacle := box(world,Vector3(1,0.9,0),Vector3(0.4,1.8,1),2)
	box(world,Vector3(-2,1.65,2),Vector3(1,0.3,1),2)
	await physics_frame
	await physics_frame
	var space := world.get_world_3d().direct_space_state
	var clear := Probe.path(space,Vector3(-3,0,-2),Vector3(3,0,-2))
	var blocked := Probe.path(space,Vector3(-3,0,0),Vector3(3,0,0))
	var edge := Probe.path(space,Vector3(3,0,-2),Vector3(4.9,0,-2))
	var ceiling := Probe.path(space,Vector3(-3,0,2),Vector3(-1,0,2))
	var other_floor := Probe.path(space,Vector3(-3,0,-2),Vector3(3,3,-2))
	var limited := Probe.path(space,Vector3(-3,0,-2),Vector3(3,0,-2),{"max_samples":2})
	var excluded: Array[RID] = [obstacle.get_rid()]
	var ignoring := Probe.path(space,Vector3(-3,0,0),Vector3(3,0,0),{},excluded)
	world.free()
	if clear["status"] != "clear" or blocked["status"] != "blocked" or edge["status"] != "unsupported" or ceiling["status"] != "blocked" or other_floor["status"] != "wrong_elevation" or limited["status"] != "budget" or ignoring["status"] != "clear":
		push_error("Traversal probe mismatch: %s" % [[clear["status"],blocked["status"],edge["status"],ceiling["status"],other_floor["status"],limited["status"],ignoring["status"]]])
		quit(1)
		return
	print("DEVTOOLS_TRAVERSAL_OK ", clear["samples"])
	quit(0)
