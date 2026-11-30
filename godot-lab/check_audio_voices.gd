extends SceneTree
const Voices = preload("res://runtime/audio_voices.gd")
func _initialize() -> void:
	var v := Voices.new(3)
	if not v.set_group_limit("effect",2):
		quit(1)
		return
	var a: Dictionary = v.request("effect",1,4)
	var b: Dictionary = v.request("effect",1,2)
	var music: Dictionary = v.request("music",0,-1,true)
	var before: Array[Dictionary] = v.view()
	if v.request("effect",1)["status"] != "denied" or v.view() != before:
		quit(1)
		return
	var c: Dictionary = v.request("effect",2,1)
	if c["status"] != "admitted" or c["stolen"]["id"] != a["voice"]["id"] or v.finish(a["voice"]["id"]) or v.request("other",1)["status"] != "denied":
		quit(1)
		return
	if v.advance(1)["expired"][0]["id"] != c["voice"]["id"] or v.advance(0)["status"] != "invalid" or not v.finish(b["voice"]["id"]) or v.clear()[0]["id"] != music["voice"]["id"] or not v.view().is_empty():
		quit(1)
		return
	print("DEVTOOLS_AUDIO_VOICES_OK")
	quit(0)
