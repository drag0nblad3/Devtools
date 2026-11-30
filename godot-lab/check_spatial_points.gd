extends SceneTree
const Index = preload("res://runtime/spatial_points.gd")

func _initialize() -> void:
	var idx := Index.new(5.0)
	var rng := RandomNumberGenerator.new()
	rng.seed = 155
	var positions: Dictionary = {}
	for i: int in range(1500):
		var id: String = str(i)
		var p := Vector3(rng.randf_range(-80,80),rng.randf_range(-80,80),rng.randf_range(-80,80))
		positions[id] = p
		if not idx.put(id,p):
			push_error("index insertion failed")
			quit(1)
			return
	var checks: int = 0
	for q: int in range(80):
		var id: String = str(rng.randi_range(0,1499))
		var moved := Vector3(rng.randf_range(-80,80),rng.randf_range(-80,80),rng.randf_range(-80,80))
		positions[id] = moved
		idx.put(id,moved)
		var center := Vector3(rng.randf_range(-80,80),rng.randf_range(-80,80),rng.randf_range(-80,80))
		var expected: Array[String] = []
		for k: String in positions:
			if center.distance_squared_to(positions[k]) <= 64.0:
				expected.append(k)
		expected.sort()
		var result: Dictionary = idx.radius(center,8.0)
		var found: Array[String] = []
		for item: Dictionary in result["hits"]:
			found.append(item["id"])
		checks += result["checks"]
		if result["status"] != "complete" or found != expected:
			push_error("spatial oracle mismatch")
			quit(1)
			return
	idx.put("a",Vector3.ZERO)
	idx.put("b",Vector3.ZERO)
	var limit: Dictionary = idx.radius(Vector3.ZERO,0.0,1)
	if checks >= 12000 or limit["status"] != "budget" or not idx.remove("a") or idx.count() != 1501 or idx.radius(Vector3.ZERO,1000.0)["status"] != "range_limit":
		push_error("spatial budget or removal regression")
		quit(1)
		return
	print("DEVTOOLS_SPATIAL_POINTS_OK checks=",checks," brute_force=120000")
	quit(0)
