extends SceneTree
const Objectives = preload("res://runtime/objective_tracker.gd")
func _initialize() -> void:
	var definitions: Array[Dictionary] = [{"id":"a","event":"done","match":{"target":"x"},"count":2},{"id":"b","event":"inspect","optional":true},{"id":"c","event":"finish"}]
	var a := Objectives.new()
	var b := Objectives.new()
	if not a.configure(definitions) or not b.configure(definitions):
		quit(1)
		return
	a.observe(1,"done",{"target":"y"})
	a.observe(2,"done",{"target":"x"})
	if a.observe(2,"done",{"target":"x"})["status"] != "duplicate" or a.view()["progress"][0] != 1 or a.observe(3,"done",{"target":"x"})["completed"] != "a" or a.skip()["skipped"] != "b" or not b.restore_checkpoint(a.checkpoint()) or a.observe(4,"finish") != b.observe(4,"finish") or a.view()["status"] != "complete":
		quit(1)
		return
	a.dismiss()
	a.restart()
	if a.observe(4,"done",{"target":"x"})["status"] != "duplicate" or a.view()["current"] != "a":
		quit(1)
		return
	print("DEVTOOLS_OBJECTIVE_TRACKER_OK")
	quit(0)
