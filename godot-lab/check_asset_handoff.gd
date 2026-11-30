extends SceneTree
const Handoff = preload("res://runtime/asset_handoff.gd")
func _initialize() -> void:
	call_deferred("_run")
func _run() -> void:
	var path: String = "user://handoff-"+str(OS.get_process_id())+"-"+str(Time.get_ticks_usec())+".tres"
	if ResourceSaver.save(Gradient.new(),path) != OK:
		quit(1)
		return
	var h := Handoff.new(2,1,1)
	var first: Array[Dictionary] = [{"id":"old","path":path,"hint":"Gradient"}]
	var old: int = h.begin(first)["generation"]
	h.poll(2)
	var next: Array[Dictionary] = [{"id":"main","path":path+"-missing","fallback":path,"hint":"Gradient"},{"id":"optional","path":path+"-optional","required":false}]
	var generation: int = h.begin(next)["generation"]
	var deadline: int = Time.get_ticks_msec()+10000
	var valid: bool = h.take(old)["status"] == "unavailable"
	while h.view()["status"] == "loading" and Time.get_ticks_msec() < deadline:
		var progress: Dictionary = h.poll(1)
		valid = valid and progress["used"] <= 1
		await create_timer(0.001).timeout
	var result: Dictionary = h.take(generation)
	valid = valid and result["status"] == "complete" and result.get("resources",{}).get("main") is Gradient and result.get("fallback",[]) == ["main"] and result.get("missing_optional",[]) == ["optional"] and h.take(generation)["status"] == "unavailable"
	var bad: Array[Dictionary] = [{"id":"required","path":path+"-missing"}]
	var bad_id: int = h.begin(bad)["generation"]
	h.poll(2)
	h.poll(2)
	valid = valid and h.view()["status"] == "failed" and h.take(bad_id)["status"] == "unavailable"
	DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
	if not valid:
		push_error("asset handoff failed: "+str(result.get("status"))+" "+str(h.view()))
		quit(1)
		return
	print("DEVTOOLS_ASSET_HANDOFF_OK stale=verified fallback=verified")
	quit(0)
