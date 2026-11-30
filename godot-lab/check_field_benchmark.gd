extends SceneTree
const Dense = preload("res://runtime/scalar_field.gd")
const Sparse = preload("res://runtime/sparse_field.gd")
const STEPS: int = 12
const REPEATS: int = 3
const BUDGET: int = 4096

func _run_field(shape: Vector3i, points: Array[Vector3i], sparse: bool) -> Dictionary:
	var field: RefCounted = Sparse.new() if sparse else Dense.new()
	var configured: bool = field.configure(shape,shape.x*shape.y) if sparse else field.configure(shape)
	if not configured:
		return {}
	for p: Vector3i in points:
		if not field.deposit(p,1.0):
			return {}
	var start: int = Time.get_ticks_usec()
	var visits: int = 0
	for _tick: int in range(STEPS):
		var begun: bool = field.begin_step(PackedFloat64Array([0.125,0.125,0.125,0.125,0,0])) if sparse else field.begin_step(Vector3(0.125,0.125,0.0))
		if not begun:
			return {}
		while true:
			var r: Dictionary = field.advance(BUDGET)
			visits += r["used"]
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
	return {"values":values,"visits":visits,"active":active,"mass":field.total(),"usec":elapsed}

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
			var dense: Dictionary = {}
			var sparse: Dictionary = {}
			var dense_times: Array[int] = []
			var sparse_times: Array[int] = []
			var max_error: float = 0.0
			for repeat: int in range(REPEATS+1):
				# Alternate run order to reduce consistent warm-cache bias.
				var a: Dictionary
				var b: Dictionary
				if repeat%2 == 0:
					a = _run_field(shape,points,false)
					b = _run_field(shape,points,true)
				else:
					b = _run_field(shape,points,true)
					a = _run_field(shape,points,false)
				if a.is_empty() or b.is_empty() or a["active"] != b["active"] or absf(a["mass"]-sources) > 0.000001 or absf(b["mass"]-sources) > 0.000001:
					push_error("field benchmark conservation")
					quit(1)
					return
				for i: int in range(a["values"].size()):
					max_error = maxf(max_error,absf(a["values"][i]-b["values"][i]))
				if max_error > 0.000000001 or (repeat > 0 and (a["values"] != dense["values"] or b["values"] != sparse["values"] or a["visits"] != dense["visits"] or b["visits"] != sparse["visits"])):
					push_error("field benchmark oracle mismatch")
					quit(1)
					return
				dense = a
				sparse = b
				if repeat > 0:
					dense_times.append(a["usec"])
					sparse_times.append(b["usec"])
			var dt: Array[int] = dense_times.duplicate()
			var st: Array[int] = sparse_times.duplicate()
			dt.sort()
			st.sort()
			print("DEVTOOLS_FIELD_BENCH_ROW ",JSON.stringify({"side":side,"sources":sources,"steps":STEPS,"dense_visits":dense["visits"],"sparse_visits":sparse["visits"],"active":dense["active"],"max_error":max_error,"dense_usec":dense_times,"sparse_usec":sparse_times,"dense_median_usec":dt[1],"sparse_median_usec":st[1]}))
			cases += 1
	print("DEVTOOLS_FIELD_BENCH_OK cases=",cases)
	quit(0)
