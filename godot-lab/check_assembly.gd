extends SceneTree
const Loader = preload("res://assembly_loader.gd")

func _initialize() -> void:
	call_deferred("_run")


func _run() -> void:
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://assemblies/assembly.json"))
	if not data is Dictionary:
		quit(1)
		return
	for lod: int in range(3):
		var model: Node3D = Loader.build("res://assemblies/assembly.json", lod)
		if model == null:
			push_error("Assembly failed")
			quit(1)
			return
		root.add_child(model)
		var nodes: Dictionary = {}
		for part: Dictionary in data["parts"]:
			var parent: Node3D = model if part["parent"] == null else nodes[part["parent"]]
			var pivot := parent.get_node_or_null(str(part["id"])) as Node3D
			if pivot == null or not pivot.position.is_equal_approx(Loader.vector(part["position"])):
				push_error("Pivot mismatch")
				quit(1)
				return
			nodes[part["id"]] = pivot
			var levels: Array = part["levels"]
			if levels.is_empty():
				continue
			var visual := pivot.get_node_or_null("Visual") as MeshInstance3D
			var entry: Dictionary = levels[mini(lod, levels.size() - 1)]
			if visual == null or not visual.position.is_equal_approx(Loader.vector(part["meshOffset"])) or not visual.mesh.get_aabb().size.is_equal_approx(Loader.vector(entry["report"]["size"])):
				push_error("Mesh offset or bounds mismatch")
				quit(1)
				return
		var elbow: Node3D = nodes["LeftElbow"]
		var shoulder: Node3D = nodes["LeftShoulder"]
		var before := elbow.global_position
		shoulder.rotate_z(0.4)
		if before.is_equal_approx(elbow.global_position):
			push_error("Child did not follow pivot")
			quit(1)
			return
		model.free()
	print("DEVTOOLS_ASSEMBLY_OK")
	quit(0)
