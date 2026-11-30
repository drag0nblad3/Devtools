extends SceneTree
const Loader = preload("res://runtime/asset_requests.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var prefix: String = "user://asset-fixture-"+str(OS.get_process_id())+"-"+str(Time.get_ticks_usec())
	var paths: Array[String] = [prefix+"-a.tres",prefix+"-b.tres",prefix+"-c.tres"]
	for path: String in paths:
		if ResourceSaver.save(Gradient.new(),path) != OK:
			quit(1)
			return
	var queue := Loader.new(4,1,1)
	var low: Dictionary = queue.request(paths[0],0,"Gradient")
	var high: Dictionary = queue.request(paths[1],2,"Gradient")
	var cancel: Dictionary = queue.request(paths[2],1,"Gradient")
	var success: bool = low["status"] == "queued" and high["status"] == "queued" and cancel["status"] == "queued" and queue.request(paths[1])["status"] == "rejected" and queue.cancel(cancel["id"])
	var received: Array[Dictionary] = []
	var deadline: int = Time.get_ticks_msec()+10000
	while success and Time.get_ticks_msec() < deadline:
		var result: Dictionary = queue.poll(2)
		if result["used"] > 2:
			success = false
			break
		received.append_array(result["events"])
		if result["status"] == "complete":
			break
		await create_timer(0.001).timeout
	success = success and received.size() == 3
	if success:
		success = received[0]["status"] == "cancelled" and received[1]["id"] == high["id"] and received[1]["resource"] is Gradient and received[2]["id"] == low["id"] and received[2]["resource"] is Gradient and queue.stats()["retained"] == 1
	if success:
		var cached: Dictionary = queue.request(paths[0])
		var receipt: Dictionary = queue.poll(1)
		success = receipt["status"] == "complete" and receipt["events"][0]["id"] == cached["id"] and receipt["events"][0]["resource"] == received[2]["resource"]
		queue.clear_cache()
		var active: Dictionary = queue.request(paths[2],0,"Gradient")
		queue.poll(1)
		success = success and queue.cancel(active["id"])
		deadline = Time.get_ticks_msec()+10000
		while success and Time.get_ticks_msec() < deadline:
			var result: Dictionary = queue.poll(1)
			if result["status"] == "complete":
				success = result["events"].size() == 1 and result["events"][0]["status"] == "cancelled" and not result["events"][0].has("resource")
				break
			await create_timer(0.001).timeout
		success = success and queue.stats()["active"] == 0
		var missing: Dictionary = queue.request(prefix+"-missing.tres")
		var missing_result: Dictionary = queue.poll(1)
		success = success and missing_result["events"][0]["id"] == missing["id"] and missing_result["events"][0]["status"] == "missing"
	for path: String in paths:
		DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
	if not success:
		push_error("asset request coordinator fixture failed")
		quit(1)
		return
	print("DEVTOOLS_ASSET_REQUESTS_OK priority=verified cancellation=verified")
	quit(0)
