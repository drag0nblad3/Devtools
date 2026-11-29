extends SceneTree
const Queries = preload("res://runtime/physics_queries.gd")
const Utility = preload("res://runtime/utility_ai.gd")
var failed := false

func _initialize() -> void:
	call_deferred("_run")

func expect(ok: bool, message: String) -> void:
	if not ok:
		push_error(message)
		failed = true

func box(parent: Node3D, at: Vector3, size: Vector3) -> StaticBody3D:
	var body := StaticBody3D.new()
	var collider := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	collider.shape = shape
	body.add_child(collider)
	parent.add_child(body)
	body.position = at
	return body

func _run() -> void:
	var world := Node3D.new()
	root.add_child(world)
	box(world, Vector3(0,-0.5,0), Vector3(24,1,24))
	var obstacle := box(world, Vector3(5,2,0), Vector3(1,2,2))
	await physics_frame
	await physics_frame
	var space := world.get_world_3d().direct_space_state
	var hit := Queries.ground(space, Vector3(0,2,0), 1, 4, 40)
	expect(hit["status"] == "walkable" and absf(hit["position"].y) < 0.001 and hit["normal"].is_equal_approx(Vector3.UP), "Ground contact")
	var sweep := Queries.sphere_cast(space, Vector3(0,2,0), Vector3(10,0,0), 0.5)
	expect(sweep["status"] == "blocked" and absf(float(sweep["safe_fraction"]) - 0.4) < 0.02, "Continuous obstacle sweep")
	expect(Queries.sphere_cast(space, Vector3(5,2,0), Vector3(10,0,0), 0.5)["status"] == "overlap", "Initial overlap")
	var exclude: Array[RID] = [obstacle.get_rid()]
	expect(Queries.sphere_cast(space, Vector3(0,2,0), Vector3(10,0,0), 0.5, 1, exclude)["status"] == "clear", "Exclusion")
	world.free()
	var actions: Array[Dictionary] = [{"id":"a","legal":true,"features":{"benefit":0.8,"risk":0.2}},{"id":"b","legal":true,"features":{"benefit":0.7,"risk":0.1}},{"id":"forbidden","legal":false,"features":{"benefit":1.0,"risk":0.0}}]
	var weights := {"benefit":2.0,"risk":-1.0}
	var best := Utility.choose(actions, weights)
	expect(best["selected"]["id"] == "a" and best["ranked"].size() == 2 and is_equal_approx(best["selected"]["score"], 1.4), "Utility scoring")
	var rng := RandomNumberGenerator.new()
	rng.seed = 9
	var seen: Dictionary = {}
	for i: int in range(100):
		var choice := Utility.choose(actions, weights, 1.0, 2, 0.11, rng)
		expect(choice["regret"] <= 0.11 and choice["selected"]["id"] != "forbidden", "Utility legality/regret")
		seen[choice["selected"]["id"]] = true
	expect(seen.size() == 2, "Individual variation")
	if not failed:
		print("DEVTOOLS_PHYSICS_AI_OK")
	quit(1 if failed else 0)
