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
	print("DEVTOOLS_NUMERIC_WORKERS_OK results=",received.size())
	quit(0)
