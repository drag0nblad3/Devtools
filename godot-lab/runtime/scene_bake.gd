extends RefCounted
## Pack a newly generated visual-only scene without losing child pivots.
## The source must be a standalone generated tree, not an existing live game scene.

static func _own(node: Node, owner_root: Node) -> void:
	for child: Node in node.get_children():
		child.owner = owner_root
		_own(child, owner_root)


static func save_generated(model: Node3D, path: String) -> Error:
	if model == null or model.get_parent() != null or not path.begins_with("user://") or not path.ends_with(".scn"):
		return ERR_INVALID_PARAMETER
	if FileAccess.file_exists(path):
		return ERR_ALREADY_EXISTS
	var result := DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(path.get_base_dir()))
	if result != OK:
		return result
	_own(model, model)
	var scene := PackedScene.new()
	result = scene.pack(model)
	if result != OK:
		return result
	return ResourceSaver.save(scene, path, ResourceSaver.FLAG_COMPRESS)
