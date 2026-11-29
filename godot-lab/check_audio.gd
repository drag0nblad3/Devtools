extends SceneTree
## Check generated WAV assets import as playable mono streams with expected durations.

func _initialize() -> void:
	call_deferred("_run")


func _run() -> void:
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://audio/audio.json"))
	if not data is Dictionary or not data.has("effects") or data["effects"].size() != 8:
		push_error("Missing audio fixture")
		quit(1)
		return
	for entry: Dictionary in data["effects"]:
		var stream := load("res://audio/" + str(entry["file"])) as AudioStreamWAV
		if stream == null or stream.stereo or absf(stream.get_length() - float(entry["duration"])) > 0.025:
			push_error("WAV import mismatch " + str(entry["file"]))
			quit(1)
			return
	print("DEVTOOLS_AUDIO_OK ", data["effects"].size())
	quit(0)
