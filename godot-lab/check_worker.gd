extends SceneTree
const Worker = preload("res://runtime/route_worker.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var worker := Worker.new()
	if not worker.start_worker(2):
		quit(1)
		return
	var costs := PackedFloat64Array()
	costs.resize(25600)
	costs.fill(1.0)
	var stale_id: int = worker.submit(160, 160, costs, 0, 25599, 0, true, 0.0)
	worker.set_revision(1)
	var id: int = worker.submit(160, 160, costs, 0, 25599, 1)
	costs.fill(0.0)
	var rejected: int = worker.submit(160, 160, costs, 0, 25599, 0)
	var deadline: int = Time.get_ticks_msec() + 10000
	var found := false
	var bad := stale_id < 0 or id < 0 or rejected != -1
	while Time.get_ticks_msec() < deadline and not found:
		for item: Dictionary in worker.drain():
			if item["revision"] != 1 or item["id"] != id:
				bad = true
			else:
				var r: Dictionary = item["result"]
				found = r["status"] == "found" and absf(float(r["cost"]) - 159.0 * sqrt(2.0)) < 0.00001
				if not found: bad = true
		await create_timer(0.005).timeout
	worker.shutdown()
	if bad or not found:
		push_error("Worker revision/snapshot parity failed")
		quit(1)
		return
	if not worker.start_worker(1):
		quit(1)
		return
	costs.fill(1.0)
	var a: int = worker.submit(160, 160, costs, 0, 25599, 1)
	var b: int = worker.submit(160, 160, costs, 0, 25599, 1)
	worker.shutdown()
	if a < 0 or b != -1:
		push_error("Worker capacity failed")
		quit(1)
		return
	print("DEVTOOLS_WORKER_OK")
	quit(0)
