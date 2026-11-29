extends SceneTree
const Model = preload("res://assembly_loader.gd")
const Clip = preload("res://runtime/clip_loader.gd")

func _initialize() -> void:
	call_deferred("_run")


func _run() -> void:
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://animations/clips.json"))
	if not data is Dictionary:
		quit(1)
		return
	var model: Node3D = Model.build("res://assemblies/assembly.json", 0)
	if model == null:
		quit(1)
		return
	root.add_child(model)
	var player := AnimationPlayer.new()
	model.add_child(player)
	player.root_node = NodePath("..")
	var library := AnimationLibrary.new()
	for spec: Dictionary in data["clips"]:
		var animation: Animation = Clip.build(spec, model)
		if animation == null or library.add_animation(str(spec["id"]), animation) != OK:
			push_error("Clip build failed")
			quit(1)
			return
	player.add_animation_library("", library)
	var checked: int = 0
	for sample: Dictionary in data["checks"]:
		player.play(str(sample["id"]))
		player.seek(float(sample["time"]), true)
		for entry: Dictionary in sample["pose"]:
			var node := model.get_node(NodePath(str(entry["path"]))) as Node3D
			var v: Array = entry["value"]
			var ok := false
			if entry["channel"] == "rotation":
				var expected := Quaternion(float(v[0]), float(v[1]), float(v[2]), float(v[3]))
				ok = absf(node.quaternion.dot(expected)) > 0.9999
			else:
				ok = node.position.is_equal_approx(Vector3(float(v[0]), float(v[1]), float(v[2])))
			if not ok:
				push_error("Clip parity failed " + str(sample["id"]) + " " + str(entry["path"]))
				quit(1)
				return
			checked += 1
		player.stop()
	model.free()
	print("DEVTOOLS_ANIMATION_OK ", checked)
	quit(0)
