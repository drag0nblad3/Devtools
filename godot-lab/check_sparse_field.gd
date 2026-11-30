extends SceneTree
const Sparse = preload("res://runtime/sparse_field.gd")
const Dense = preload("res://runtime/scalar_field.gd")
const FRACTIONS = [0.125,0.125,0.125,0.125,0.0625,0.0625]

func _finish(field: RefCounted, budget: int) -> Dictionary:
	var total: int = 0
	while true:
		var r: Dictionary = field.advance(budget)
		total += r["used"]
		if r["status"] != "pending":
			r["visits"] = total
			return r
	return {}

func _initialize() -> void:
	var s := Sparse.new()
	var d := Dense.new()
	var shape := Vector3i(10,8,3)
	var wall := Vector3i(4,3,1)
	var walls: Array[Vector3i] = [wall]
	if not s.configure(shape) or not d.configure(shape,walls) or not s.set_blocked(wall):
		quit(1)
		return
	for p: Vector3i in [Vector3i(3,3,1),Vector3i(7,4,1)]:
		s.deposit(p,5.0)
		d.deposit(p,5.0)
	for tick: int in range(10):
		s.begin_step(PackedFloat64Array(FRACTIONS),0.02)
		d.begin_step(Vector3(0.125,0.125,0.0625),0.02)
		if _finish(s,7)["status"] != "complete" or _finish(d,11)["status"] != "complete":
			quit(1)
			return
		for z: int in range(shape.z):
			for y: int in range(shape.y):
				for x: int in range(shape.x):
					var p := Vector3i(x,y,z)
					if absf(s.sample(p)-d.sample(p)) > 0.000000001:
						push_error("sparse dense oracle mismatch")
						quit(1)
						return
	var copy := Sparse.new()
	if not copy.restore_checkpoint(bytes_to_var(var_to_bytes(s.checkpoint()))) or copy.checkpoint() != s.checkpoint():
		quit(1)
		return
	var big := Sparse.new()
	big.configure(Vector3i(1000,1000,1))
	big.deposit(Vector3i(500,500,0),1.0)
	var visits: int = 0
	for tick: int in range(10):
		big.begin_step(PackedFloat64Array([0.1,0.1,0.1,0.1,0.0,0.0]))
		var r: Dictionary = _finish(big,17)
		visits += r["visits"]
	if visits != 670 or big.active() != 221 or absf(big.total()-1.0) > 0.000000001:
		push_error("sparse work or conservation failed")
		quit(1)
		return
	var bounded := Sparse.new()
	bounded.configure(Vector3i(10,10,1),2)
	bounded.deposit(Vector3i(5,5,0),1.0)
	var saved: Dictionary = bounded.checkpoint()
	bounded.begin_step(PackedFloat64Array([0.1,0.1,0.1,0.1,0.0,0.0]))
	if _finish(bounded,1)["status"] != "capacity_or_overflow" or bounded.checkpoint() != saved:
		quit(1)
		return
	# Changing directional masks and wall state must retain exact source ordering.
	var drift := Sparse.new()
	if not drift.configure(Vector3i(4,1,1)) or not drift.deposit(Vector3i.ZERO,8.0) or not drift.set_blocked(Vector3i(1,0,0)):
		quit(1)
		return
	if not drift.begin_step(PackedFloat64Array([1,0,0,0,0,0]),0.25) or _finish(drift,1)["status"] != "complete" or drift.sample(Vector3i.ZERO) != 6.0:
		quit(1)
		return
	if not drift.set_blocked(Vector3i(1,0,0),false) or not drift.begin_step(PackedFloat64Array([1,0,0,0,0,0])) or _finish(drift,1)["status"] != "complete" or drift.sample(Vector3i(1,0,0)) != 6.0:
		quit(1)
		return
	if not drift.begin_step(PackedFloat64Array([0,0.5,0,0,0,0])) or _finish(drift,1)["status"] != "complete" or drift.sample(Vector3i.ZERO) != 3.0 or drift.sample(Vector3i(1,0,0)) != 3.0:
		quit(1)
		return
	if not drift.begin_step(PackedFloat64Array([0,0,0,0,0,0]),1.0) or _finish(drift,1)["status"] != "complete" or drift.active() != 0 or drift.total() != 0.0:
		quit(1)
		return
	print("DEVTOOLS_SPARSE_FIELD_OK visits=",visits," dense=10000000")
	quit(0)
