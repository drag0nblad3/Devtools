extends RefCounted
## Instantiates original visual-only district geometry; no collision or game rules.
static func build(path: String, batched: bool) -> Node3D:
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	if not data is Dictionary:
		return null
	var model := Node3D.new()
	var materials: Dictionary = {}
	for role: String in data["materials"]:
		var material := StandardMaterial3D.new()
		material.albedo_color = Color.html(str(data["materials"][role]))
		material.roughness = 0.9
		materials[role] = material
	for entry: Dictionary in data["batches" if batched else "individual"]:
		var mesh := load(path.get_base_dir().path_join(str(entry["file"]))) as Mesh
		if mesh == null:
			model.free()
			return null
		var node := MeshInstance3D.new()
		node.mesh = mesh
		node.material_override = materials[entry["material"]]
		model.add_child(node)
	return model
