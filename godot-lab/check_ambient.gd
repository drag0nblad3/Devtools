extends SceneTree
const Ambient = preload("res://runtime/ambient_stream.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://ambient/ambient.json"))
	if not data is Dictionary or data["loops"].size() != 3:
		quit(1)
		return
	for entry: Dictionary in data["loops"]:
		var source := AudioStreamWAV.load_from_file("res://ambient/" + str(entry["file"]), {"compress/mode": 0})
		var stream := Ambient.build(source, int(entry["loopBegin"]), int(entry["loopEnd"]))
		if stream == null or stream == source or stream.loop_mode != AudioStreamWAV.LOOP_FORWARD or stream.loop_begin != 0 or stream.loop_end != int(entry["loopEnd"]) or absf(stream.get_length() - float(entry["duration"])) > 0.025:
			push_error("Ambient loop import failed")
			quit(1)
			return
	print("DEVTOOLS_AMBIENT_OK")
	quit(0)
