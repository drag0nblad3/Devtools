extends SceneTree
const Pool = preload("res://runtime/numeric_worker_pool.gd")
const REPEATS: int = 5
const JOBS: int = 128
const VALUES: int = 32

static func _kernel(input: PackedFloat64Array) -> PackedFloat64Array:
	var result := PackedFloat64Array()
	result.resize(input.size())
	for i: int in range(input.size()):
		result[i] = input[i]*2.0+1.0
	return result

func _run_batch(pool: RefCounted, inputs: Array[PackedFloat64Array], batch: bool) -> Dictionary:
	var started: int = Time.get_ticks_usec()
	var ids := PackedInt64Array()
	if batch:
		ids = pool.submit_batch(inputs,0)
	else:
		for input: PackedFloat64Array in inputs:
			var id: int = pool.submit(input,0)
			if id < 0:
				return {}
			ids.append(id)
	var dispatch: int = Time.get_ticks_usec()-started
	if ids.size() != inputs.size():
		return {}
	var mapping: Dictionary = {}
	for i: int in range(ids.size()):
		mapping[ids[i]] = i
	var output: Dictionary = {}
	var deadline: int = Time.get_ticks_usec()+10000000
	while output.size() < ids.size() and Time.get_ticks_usec() < deadline:
		for r: Dictionary in pool.drain(32):
			var id: int = r["id"]
			if not mapping.has(id) or output.has(id) or r["status"] != "complete" or r["revision"] != 0:
				return {}
			output[id] = r["output"]
		if output.size() < ids.size():
			OS.delay_usec(100)
	var barrier: int = Time.get_ticks_usec()-started
	if output.size() != ids.size():
		return {}
	for id: int in output:
		if output[id] != _kernel(inputs[mapping[id]]):
			return {}
	return {"dispatch":dispatch,"barrier":barrier}

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var inputs: Array[PackedFloat64Array] = []
	for j: int in range(JOBS):
		var data := PackedFloat64Array()
		data.resize(VALUES)
		for i: int in range(VALUES):
			data[i] = float(j+i)*0.125
		inputs.append(data)
	for workers: int in [1,4]:
		var pool := Pool.new()
		if not pool.start(_kernel,workers,JOBS):
			quit(1)
			return
		var dispatch: Array[Array] = [[],[]]
		var barrier: Array[Array] = [[],[]]
		var failure: bool = false
		for repeat: int in range(REPEATS+1):
			for offset: int in range(2):
				var mode: int = (repeat+offset)%2
				var r: Dictionary = _run_batch(pool,inputs,mode==1)
				if r.is_empty():
					failure = true
					break
				if repeat > 0:
					dispatch[mode].append(r["dispatch"])
					barrier[mode].append(r["barrier"])
			if failure:
				break
		pool.shutdown()
		if failure:
			push_error("worker dispatch comparison failed")
			quit(1)
			return
		var row: Dictionary = {"workers":workers,"jobs":JOBS,"values_per_job":VALUES}
		for mode: int in range(2):
			var name: String = "single" if mode == 0 else "batch"
			var a: Array = dispatch[mode].duplicate()
			var b: Array = barrier[mode].duplicate()
			a.sort()
			b.sort()
			row[name+"_dispatch_usec"] = dispatch[mode]
			row[name+"_barrier_usec"] = barrier[mode]
			row[name+"_dispatch_median_usec"] = a[REPEATS/2]
			row[name+"_barrier_median_usec"] = b[REPEATS/2]
		print("DEVTOOLS_WORKER_DISPATCH_ROW ",JSON.stringify(row))
	print("DEVTOOLS_WORKER_DISPATCH_OK cases=2")
	quit(0)
