extends SceneTree
const Sensor = preload("res://runtime/local_sensor.gd")
const Mind = preload("res://runtime/local_agent.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var world := Node3D.new()
	root.add_child(world)
	var obstacle := StaticBody3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.5,3,1)
	var collider := CollisionShape3D.new()
	collider.shape = shape
	obstacle.add_child(collider)
	world.add_child(obstacle)
	obstacle.position = Vector3(2,0,0)
	await physics_frame
	await physics_frame
	var candidates: Array[Dictionary] = [
		{"id":"visible","position":Vector3(3,0,3),"facts":{"heard":true},"secret":"not observable"},
		{"id":"hidden","position":Vector3(4,0,0),"facts":{"hidden":true}},
		{"id":"behind","position":Vector3(-2,0,0),"facts":{"behind":true}},
		{"id":"far","position":Vector3(20,0,0),"facts":{"far":true}}]
	var space := world.get_world_3d().direct_space_state
	var result := Sensor.sense(space,Vector3.ZERO,Vector3.RIGHT,candidates,6.0,120.0)
	var mind := Mind.new("local",{"value":1.0})
	for entry: Dictionary in result["observations"]:
		mind.observe(entry["facts"],0.0)
	var facts: Dictionary = mind.view(0.0)["facts"]
	var limit := Sensor.sense(space,Vector3.ZERO,Vector3.RIGHT,candidates,6.0,120.0,1,[],1)
	world.free()
	if result["status"] != "complete" or result["observations"].size() != 1 or result["observations"][0]["id"] != "visible" or result["observations"][0].has("secret") or facts != {"heard":true} or limit["status"] != "budget":
		push_error("Local perception leaked or hid facts")
		quit(1)
		return
	print("DEVTOOLS_LOCAL_SENSOR_OK")
	quit(0)
