extends SceneTree
const Mix = preload("res://runtime/audio_mix.gd")
func _initialize() -> void:
	var m := Mix.new()
	if not m.define_group("music",0.8,1.0,2.0):
		quit(1)
		return
	var initial: Dictionary = m.transition("first",0.0)
	if m.advance(0.0)["event"]["token"] != initial["token"]:
		quit(1)
		return
	var next: Dictionary = m.transition("second",2.0)
	var a: int = m.duck("music",0.5)
	var b: int = m.duck("music",0.25)
	var mid: Dictionary = m.advance(1.0)["mix"]
	if absf(mid["current_gain"]*mid["current_gain"]+mid["incoming_gain"]*mid["incoming_gain"]-1.0) > 0.00001 or absf(m.group_gain("music")-0.2) > 0.00001 or m.transition("third",1.0)["status"] != "busy":
		quit(1)
		return
	if not m.release_duck(b) or m.release_duck(b):
		quit(1)
		return
	var done: Dictionary = m.advance(2.0)
	if done["event"]["stop"] != "first" or done["event"]["token"] != next["token"] or absf(m.group_gain("music")-0.3) > 0.00001:
		quit(1)
		return
	m.release_duck(a)
	m.advance(4.0)
	var third: Dictionary = m.transition("third",2.0)
	if absf(m.group_gain("music")-0.8) > 0.00001 or m.abort(next["token"])["status"] != "stale" or m.abort(third["token"],true)["keep"] != "third" or m.view()["current"] != "third" or m.advance(3.0)["status"] != "invalid":
		quit(1)
		return
	print("DEVTOOLS_AUDIO_MIX_OK")
	quit(0)
