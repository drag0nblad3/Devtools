extends SceneTree
const Dense = preload("res://runtime/scalar_field.gd")
const Sparse = preload("res://runtime/sparse_field.gd")
const ActiveField = preload("res://runtime/active_field.gd")
const STEPS: int = 12
const REPEATS: int = 3
const BUDGET: int = 4096

func _run_field(shape: Vector3i, points: Array[Vector3i], backend: int) -> Dictionary:
	var field: RefCounted = Dense.new() if backend == 0 else (Sparse.new() if backend == 1 else ActiveField.new())
	var configured: bool = field.configure(shape,shape.x*shape.y) if backend != 0 else field.configure(shape)
	if not configured:
		return {}
	for p: Vector3i in points:
		if not field.deposit(p,1.0):
			return {}
	var start: int = Time.get_ticks_usec()
	var visits: int = 0
	var cleaned: int = 0
	for _tick: int in range(STEPS):
		var begun: bool = field.begin_step(PackedFloat64Array([0.125,0.125,0.125,0.125,0,0])) if backend != 0 else field.begin_step(Vector3(0.125,0.125,0.0))
		if not begun:
			return {}
		while true:
			var r: Dictionary = field.advance(BUDGET)
			visits += r.get("source_visits",r["used"])
			cleaned += r.get("cleaned",0)
			if r["status"] == "complete":
				break
			if r["status"] != "pending":
				return {}
	var elapsed: int = Time.get_ticks_usec()-start
	var values := PackedFloat64Array()
	values.resize(shape.x*shape.y)
	var active: int = 0
	for y: int in range(shape.y):
		for x: int in range(shape.x):
			var value: float = field.sample(Vector3i(x,y,0))
			values[x+y*shape.x] = value
			if value != 0.0:
				active += 1
	return {"values":values,"visits":visits,"cleaned":cleaned,"active":active,"mass":field.total(),"usec":elapsed}

func _initialize() -> void:
	var cases: int = 0
	for side: int in [128,512]:
		for sources: int in [1,16,256,4096]:
			var shape := Vector3i(side,side,1)
			var rng := RandomNumberGenerator.new()
			rng.seed = 19
			var selected: Dictionary = {}
			var points: Array[Vector3i] = []
			while points.size() < sources:
				var p := Vector3i(rng.randi_range(0,side-1),rng.randi_range(0,side-1),0)
				if not selected.has(p):
					selected[p] = true
					points.append(p)
			var previous: Dictionary = {}
			var samples: Array[Array] = [[],[],[]]
			var max_error: float = 0.0
			for repeat: int in range(REPEATS+1):
				# Rotate backend order to distribute warm-cache and runtime bias.
				var results: Array[Dictionary] = [{},{},{}]
				for offset: int in range(3):
					var backend: int = (offset+repeat)%3
					var result: Dictionary = _run_field(shape,points,backend)
					if result.is_empty() or absf(result["mass"]-sources) > 0.000001:
						push_error("field benchmark conservation")
						quit(1)
						return
					results[backend] = result
					if repeat > 0:
						samples[backend].append(result["usec"])
						if result["values"] != previous[backend]["values"] or result["visits"] != previous[backend]["visits"] or result["cleaned"] != previous[backend]["cleaned"]:
							push_error("field benchmark nondeterminism")
							quit(1)
							return
				for backend: int in [1,2]:
					if results[backend]["active"] != results[0]["active"]:
						push_error("field active count mismatch")
						quit(1)
						return
					for i: int in range(results[0]["values"].size()):
						max_error = maxf(max_error,absf(results[0]["values"][i]-results[backend]["values"][i]))
				if max_error > 0.000000001:
					push_error("field benchmark oracle mismatch")
					quit(1)
					return
				for backend: int in range(3):
					previous[backend] = results[backend]
			var row: Dictionary = {"side":side,"sources":sources,"steps":STEPS,"active":previous[0]["active"],"max_error":max_error}
			var names: Array[String] = ["dense","sparse","packed_active"]
			for backend: int in range(3):
				var key: String = names[backend]
				var sorted: Array = samples[backend].duplicate()
				sorted.sort()
				row[key+"_visits"] = previous[backend]["visits"]
				row[key+"_cleaned"] = previous[backend]["cleaned"]
				row[key+"_usec"] = samples[backend]
				row[key+"_median_usec"] = sorted[1]
			print("DEVTOOLS_FIELD_BENCH_ROW ",JSON.stringify(row))
			cases += 1
	print("DEVTOOLS_FIELD_BENCH_OK cases=",cases)
	quit(0)
