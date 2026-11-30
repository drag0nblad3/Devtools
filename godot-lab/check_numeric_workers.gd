extends SceneTree
const Pool = preload("res://runtime/numeric_worker_pool.gd")

static func _kernel(input: PackedFloat64Array) -> PackedFloat64Array:
	var out := PackedFloat64Array()
	out.resize(input.size())
	for i: int in range(input.size()):
		out[i] = input[i]*input[i]+float(i)
	return out

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var pool := Pool.new()
	if not pool.start(_kernel,3,8):
		quit(1)
		return
	var input := PackedFloat64Array([1.0,2.0,3.0])
	var stale: int = pool.submit(input,0)
	pool.set_revision(1)
	var ids: Dictionary = {}
	for i: int in range(6):
		var id: int = pool.submit(input,1)
		ids[id] = true
	var cancelled: int = pool.submit(input,1)
	var bad: bool = stale < 0 or cancelled < 0 or not pool.cancel(cancelled) or pool.submit(input,0) != -1 or ids.size() != 6 or ids.has(-1)
	input.fill(99.0)
	var deadline: int = Time.get_ticks_msec()+10000
	var received: Dictionary = {}
	while Time.get_ticks_msec() < deadline and received.size() < ids.size():
		for r: Dictionary in pool.drain(2):
			if not ids.has(r["id"]) or received.has(r["id"]) or r["revision"] != 1 or r["status"] != "complete" or r["output"] != PackedFloat64Array([1.0,5.0,11.0]):
				bad = true
			received[r["id"]] = true
		await create_timer(0.002).timeout
	pool.shutdown()
	if bad or received.size() != 6 or not pool.start(_kernel,1,1):
		push_error("numeric worker revision or result regression")
		quit(1)
		return
	var first: int = pool.submit(PackedFloat64Array([2.0]),1)
	var overflow: int = pool.submit(PackedFloat64Array([3.0]),1)
	pool.shutdown()
	if first < 0 or overflow != -1:
		push_error("numeric worker capacity regression")
		quit(1)
		return
	# Rapid obsolete work must not accumulate an unbounded semaphore backlog.
	if not pool.start(_kernel,2,8):
		quit(1)
		return
	var storm_ok: bool = true
	var accepted: int = 0
	for i: int in range(2,5002):
		pool.set_revision(i)
		var job: int = pool.submit(PackedFloat64Array([2.0]),i)
		if job >= 0:
			accepted += 1
			if not pool.cancel(job):
				storm_ok = false
				break
		var stats: Dictionary = pool.stats()
		if stats["wake_pending"] < 0 or stats["wake_pending"] > 2 or stats["wake_peak"] > 2 or stats["pending"]+stats["active"]+stats["completed"] > 8:
			storm_ok = false
			break
	pool.set_revision(5002)
	var final_id: int = pool.submit(PackedFloat64Array([4.0]),5002)
	var final_ok: bool = false
	deadline = Time.get_ticks_msec()+10000
	while not final_ok and Time.get_ticks_msec() < deadline and storm_ok:
		for result: Dictionary in pool.drain():
			if result["id"] != final_id or result["revision"] != 5002 or result["status"] != "complete" or result["output"] != PackedFloat64Array([16.0]):
				storm_ok = false
				break
			final_ok = true
		if not final_ok:
			await create_timer(0.001).timeout
	var peak: int = pool.stats()["wake_peak"]
	pool.shutdown()
	if not storm_ok or not final_ok or accepted < 1 or final_id < 0:
		push_error("worker cancellation storm or wake accounting regression")
		quit(1)
		return
	print("DEVTOOLS_NUMERIC_WORKERS_OK results=",received.size()," cancelled_attempts=5000 accepted=",accepted," peak_wakes=",peak)
	quit(0)
