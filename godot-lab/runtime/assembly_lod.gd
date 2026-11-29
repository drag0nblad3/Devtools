extends RefCounted
## Preload generated part meshes, then swap resources in-place without replacing pivots.
## Use one instance per model. Cache once during loading, not during combat.

var _visuals: Array[MeshInstance3D] = []
var _levels: Array = []
var level: int = -1


func bind(model: Node3D, manifest_path: String) -> bool:
	_visuals.clear()
	_levels.clear()
	level = -1
	if model == null:
		return false
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(manifest_path))
	if not data is Dictionary or not data.has("parts"):
		return false
	var pivots: Dictionary = {}
	var visuals: Array[MeshInstance3D] = []
	var levels: Array = []
	for part: Dictionary in data["parts"]:
		var parent: Node3D = model if part["parent"] == null else pivots.get(part["parent"])
		if parent == null:
			return false
		var pivot := parent.get_node_or_null(str(part["id"])) as Node3D
		if pivot == null:
			return false
		pivots[part["id"]] = pivot
		if part["levels"].is_empty():
			continue
		var visual := pivot.get_node_or_null("Visual") as MeshInstance3D
		if visual == null:
			return false
		var meshes: Array[Mesh] = []
		for entry: Dictionary in part["levels"]:
			var mesh := load(manifest_path.get_base_dir().path_join(str(entry["file"]))) as Mesh
			if mesh == null:
				return false
			meshes.append(mesh)
		visuals.append(visual)
		levels.append(meshes)
	_visuals = visuals
	_levels = levels
	return not _visuals.is_empty()


func set_level(value: int) -> bool:
	if value < 0 or _visuals.is_empty():
		return false
	for visual: MeshInstance3D in _visuals:
		if not is_instance_valid(visual):
			return false
	if value == level:
		return true
	for i: int in _visuals.size():
		var choices: Array = _levels[i]
		_visuals[i].mesh = choices[mini(value, choices.size() - 1)]
	level = value
	return true
