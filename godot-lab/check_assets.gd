extends SceneTree
## Cross-check the new portable asset outputs against Godot's actual imports.
const Loader = preload("res://assembly_loader.gd")
var failed := false

func _initialize() -> void:
	call_deferred("_run")


func expect(ok: bool, message: String) -> void:
	if not ok:
		push_error(message)
		failed = true


func manifest(path: String) -> Dictionary:
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	expect(data is Dictionary, "Missing manifest " + path)
	return data if data is Dictionary else {}


func check_mesh(path: String, triangles: int, expected_min: Array, expected_max: Array, uv_required: bool = false) -> void:
	var mesh := load(path) as Mesh
	expect(mesh != null, "Missing mesh " + path)
	if mesh == null:
		return
	expect(int(mesh.get_faces().size() / 3.0) == triangles, "Triangle count " + path)
	var box := mesh.get_aabb()
	expect(box.position.is_equal_approx(Loader.vector(expected_min)) and box.end.is_equal_approx(Loader.vector(expected_max)), "Bounds " + path)
	if uv_required:
		for i: int in mesh.get_surface_count():
			var arrays: Array = mesh.surface_get_arrays(i)
			var uv: PackedVector2Array = arrays[Mesh.ARRAY_TEX_UV] if arrays[Mesh.ARRAY_TEX_UV] != null else PackedVector2Array()
			var normals: PackedVector3Array = arrays[Mesh.ARRAY_NORMAL] if arrays[Mesh.ARRAY_NORMAL] != null else PackedVector3Array()
			var points: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
			expect(uv.size() == points.size() and normals.size() == points.size(), "UV/normals " + path)
			for normal: Vector3 in normals:
				if normal.y <= 0.0 or absf(normal.length() - 1.0) > 0.01:
					expect(false, "Invalid terrain normal " + path)
					break


func _run() -> void:
	var simple := manifest("res://simplified/manifest.json")
	var assets: Array = simple.get("assets", [])
	expect(assets.size() == 2, "Simplification outputs")
	for entry: Dictionary in assets:
		var report: Dictionary = entry["report"]
		check_mesh("res://simplified/" + str(entry["file"]), int(report["triangles"]), report["min"], report["max"])
	if assets.size() == 2:
		expect(int(assets[1]["report"]["triangles"]) < int(assets[0]["report"]["triangles"]), "Expected simplification")
	var terrain := manifest("res://terrain/terrain.json")
	var chunks: Array = terrain.get("chunks", [])
	expect(chunks.size() == 4, "Terrain chunk count")
	for entry: Dictionary in chunks:
		check_mesh("res://terrain/" + str(entry["file"]), int(entry["triangles"]), entry["min"], entry["max"], true)
	var materials := manifest("res://materials/materials.json")
	var entries: Array = materials.get("materials", [])
	expect(entries.size() == 6, "Material families")
	for entry: Dictionary in entries:
		var maps: Dictionary = entry["maps"]
		expect(maps.size() == 4, "Material map count")
		for kind: String in maps:
			var path: String = "res://materials/" + str(maps[kind])
			var texture := load(path) as Texture2D
			expect(texture != null, "Missing imported texture " + path)
			if texture != null:
				expect(texture.get_width() == int(entry["width"]) and texture.get_height() == int(entry["height"]), "Texture dimensions " + path)
			var image := Image.load_from_file(path)
			expect(image != null and not image.is_empty(), "Invalid PNG " + path)
			if image != null and not image.is_empty() and kind == "normal":
				for y: int in range(0, image.get_height(), 8):
					for x: int in range(0, image.get_width(), 8):
						if image.get_pixel(x, y).b < 0.49:
							expect(false, "Invalid normal Z")
							break
	if not failed:
		print("DEVTOOLS_PORTABLE_ASSETS_OK")
	quit(1 if failed else 0)
