extends RefCounted
## Convert a validated portable clip into native Animation tracks.
## The target root supplies named Node3D paths. No method tracks or executable events.

static func build(clip: Dictionary, target: Node3D) -> Animation:
	var animation := Animation.new()
	animation.resource_name = str(clip["id"])
	animation.length = float(clip["duration"])
	animation.loop_mode = Animation.LOOP_LINEAR if clip["loop"] else Animation.LOOP_NONE
	for spec: Dictionary in clip["tracks"]:
		var path := NodePath(str(spec["path"]))
		var node := target.get_node_or_null(path) as Node3D
		if node == null:
			return null
		var is_rotation: bool = spec["channel"] == "rotation"
		var index := animation.add_track(Animation.TYPE_ROTATION_3D if is_rotation else Animation.TYPE_POSITION_3D)
		animation.track_set_path(index, path)
		animation.track_set_interpolation_type(index, Animation.INTERPOLATION_LINEAR)
		for key: Dictionary in spec["keys"]:
			var v: Array = key["value"]
			if is_rotation:
				animation.rotation_track_insert_key(index, float(key["time"]), Quaternion(float(v[0]), float(v[1]), float(v[2]), float(v[3])))
			else:
				animation.position_track_insert_key(index, float(key["time"]), Vector3(float(v[0]), float(v[1]), float(v[2])))
	return animation
