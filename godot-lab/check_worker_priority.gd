extends SceneTree
const Worker = preload("res://runtime/route_worker.gd")
const Snapshot = preload("res://runtime/graph_snapshot.gd")

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var queued: Array[Dictionary] = [{"priority": 0}, {"priority": 9}, {"priority": 9}, {"priority": -1}]
	if Worker.next_index(queued) != 1:
		push_error("Worker priority/FIFO mismatch")
		quit(1)
		return
	queued.remove_at(1)
	if Worker.next_index(queued) != 1:
		quit(1)
		return
	var w := Worker.new()
	if not w.start_worker(3):
		quit(1)
		return
	w.set_revision(4)
	var costs := PackedFloat64Array()
	costs.resize(16384)
	costs.fill(1.0)
	var discarded: int = w.submit(128, 128, costs, 0, 16383, 4, true, 0.0, -1, -10)
	var cancelled: bool = w.cancel(discarded)
	var keep: int = w.submit(128, 128, costs, 0, 16383, 4, true, 1.0, -1, 10)
	var seen: Array[int] = []
	var deadline: int = Time.get_ticks_msec() + 10000
	while Time.get_ticks_msec() < deadline and not seen.has(keep):
		for item: Dictionary in w.drain():
			seen.append(item["id"])
			if item["revision"] != 4 or item["result"]["status"] != "found":
				w.shutdown()
				quit(1)
				return
		await create_timer(0.005).timeout
	w.shutdown()
	if discarded < 0 or not cancelled or keep < 0 or seen != [keep] or w.cancel(keep):
		push_error("Individual cancellation mismatch")
		quit(1)
		return
	print("DEVTOOLS_WORKER_PRIORITY_OK")
	quit(0)
