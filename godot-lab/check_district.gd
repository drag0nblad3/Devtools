extends SceneTree
const Loader = preload("res://district_loader.gd")

func _initialize() -> void:
	call_deferred("_run")

func _inventory(model: Node3D) -> Dictionary:
	var triangles: int = 0
	var bounds := AABB()
	var first := true
	for child: MeshInstance3D in model.get_children():
		var box: AABB = child.transform * child.mesh.get_aabb()
		bounds = box if first else bounds.merge(box)
		first = false
		for i: int in child.mesh.get_surface_count():
			var arrays: Array = child.mesh.surface_get_arrays(i)
			var indices: PackedInt32Array = arrays[Mesh.ARRAY_INDEX] if arrays[Mesh.ARRAY_INDEX] != null else PackedInt32Array()
			var points: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
			triangles += int((indices.size() if not indices.is_empty() else points.size()) / 3.0)
	return {"bounds": bounds, "triangles": triangles, "nodes": model.get_child_count()}

func _run() -> void:
	for type: String in ["gatehouse", "roofed_hall"]:
		var path: String = "res://districts/" + type + "/district.json"
		var a: Node3D = Loader.build(path, false)
		var b: Node3D = Loader.build(path, true)
		if a == null or b == null:
			push_error("District load failed")
			quit(1)
			return
		var before := _inventory(a)
		var after := _inventory(b)
		a.free()
		b.free()
		var x: AABB = before["bounds"]
		var y: AABB = after["bounds"]
		if before["triangles"] <= 0 or before["triangles"] != after["triangles"] or not x.is_equal_approx(y) or after["nodes"] >= before["nodes"]:
			push_error("Batch parity failed " + type)
			quit(1)
			return
		print("DEVTOOLS_DISTRICT ", type, " ", before["nodes"], " -> ", after["nodes"], " nodes; triangles ", before["triangles"])
	print("DEVTOOLS_DISTRICT_OK")
	quit(0)
