extends SceneTree
## Verify OBJ import retains mesh bounds and triangle counts for every generated LOD.

func _initialize() -> void:
	call_deferred("_run")


func _run() -> void:
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://generated/manifest.json"))
	if not data is Dictionary or not data.has("assets"):
		push_error("Missing geometry manifest")
		quit(1)
		return
	var checked: int = 0
	for entry: Dictionary in data["assets"]:
		var path: String = "res://generated/" + str(entry["file"])
		var mesh: Mesh = load(path) as Mesh
		if mesh == null or mesh.get_surface_count() == 0:
			push_error("Missing imported mesh " + path)
			quit(1)
			return
		var expected: Array = entry["report"]["size"]
		var size := Vector3(float(expected[0]), float(expected[1]), float(expected[2]))
		if not mesh.get_aabb().size.is_equal_approx(size):
			push_error("Imported bounds mismatch " + path)
			quit(1)
			return
		var triangles: int = 0
		for i: int in mesh.get_surface_count():
			var arrays: Array = mesh.surface_get_arrays(i)
			var indices: PackedInt32Array = arrays[Mesh.ARRAY_INDEX] if arrays[Mesh.ARRAY_INDEX] != null else PackedInt32Array()
			var points: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
			triangles += int((indices.size() if not indices.is_empty() else points.size()) / 3.0)
		if triangles != int(entry["report"]["triangles"]):
			push_error("Imported triangle count mismatch " + path)
			quit(1)
			return
		checked += 1
	if checked == 0:
		push_error("No meshes checked")
		quit(1)
		return
	print("DEVTOOLS_MESH_IMPORT_OK ", checked)
	quit(0)
