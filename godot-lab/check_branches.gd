extends SceneTree

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://branches/branches.json"))
	if not data is Dictionary or data["branches"].size() != 40 or data["tips"].size() != 27:
		quit(1)
		return
	var triangles: int = 0
	for entry: Dictionary in data["branches"]:
		var mesh := load("res://branches/" + str(entry["file"])) as Mesh
		if mesh == null:
			quit(1)
			return
		var count: int = int(mesh.get_faces().size() / 3.0)
		if count != int(entry["report"]["triangles"]):
			push_error("Branch triangle mismatch")
			quit(1)
			return
		triangles += count
		for i: int in mesh.get_surface_count():
			var arrays: Array = mesh.surface_get_arrays(i)
			var uv: PackedVector2Array = arrays[Mesh.ARRAY_TEX_UV]
			var vertices: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
			if uv.size() != vertices.size():
				push_error("Branch UV mismatch")
				quit(1)
				return
	if triangles != int(data["triangles"]):
		quit(1)
		return
	print("DEVTOOLS_BRANCHES_OK ", triangles)
	quit(0)
