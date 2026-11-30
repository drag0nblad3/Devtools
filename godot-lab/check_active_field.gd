extends SceneTree
const ActiveField = preload("res://runtime/active_field.gd")
const Sparse = preload("res://runtime/sparse_field.gd")

func _finish(f: RefCounted, budget: int) -> Dictionary:
	var visits: int = 0
	var cleaned: int = 0
	while true:
		var r: Dictionary = f.advance(budget)
		if r["used"] > budget or r["status"] not in ["pending","complete"]:
			return {}
		visits += r["source_visits"]
		cleaned += r["cleaned"]
		if r["status"] == "complete":
			return {"visits":visits,"cleaned":cleaned}
	return {}

func _initialize() -> void:
	var f := ActiveField.new()
	var s := Sparse.new()
	var shape := Vector3i(15,12,3)
	var wall := Vector3i(4,4,1)
	if not f.configure(shape) or not s.configure(shape) or not f.set_blocked(wall) or not s.set_blocked(wall):
		quit(1)
		return
	for p: Vector3i in [Vector3i(3,4,1),Vector3i(10,8,2),Vector3i.ZERO]:
		if not f.deposit(p,2.0) or not s.deposit(p,2.0):
			quit(1)
			return
	var fractions := PackedFloat64Array([0.125,0.0625,0.125,0.0625,0.0625,0.125])
	for tick: int in range(12):
		var before: Dictionary = f.checkpoint()
		if not f.begin_step(fractions,0.0625) or not s.begin_step(fractions,0.0625):
			quit(1)
			return
		var first: Dictionary = f.advance(1)
		if first["status"] != "pending" or not f.cancel_step() or f.checkpoint() != before or not f.begin_step(fractions,0.0625):
			quit(1)
			return
		var result: Dictionary = _finish(f,7)
		if result.is_empty() or result["visits"] != before["ids"].size():
			quit(1)
			return
		while true:
			var r: Dictionary = s.advance(5)
			if r["status"] == "complete":
				break
			if r["status"] != "pending":
				quit(1)
				return
		for z: int in range(shape.z):
			for y: int in range(shape.y):
				for x: int in range(shape.x):
					var p := Vector3i(x,y,z)
					if absf(f.sample(p)-s.sample(p)) > 0.000000000001:
						push_error("packed active field parity")
						quit(1)
						return
		if absf(f.total()-6.0*pow(0.9375,tick+1)) > 0.000000001:
			quit(1)
			return
		if tick == 4:
			f.set_blocked(wall,false)
			s.set_blocked(wall,false)
	var saved: Dictionary = f.checkpoint()
	var restored := ActiveField.new()
	if not restored.restore_checkpoint(bytes_to_var(var_to_bytes(saved))) or restored.checkpoint() != saved:
		quit(1)
		return
	for model: RefCounted in [f,restored]:
		model.begin_step(fractions)
		if _finish(model,11).is_empty():
			quit(1)
			return
	if f.checkpoint() != restored.checkpoint():
		quit(1)
		return
	var limited := ActiveField.new()
	limited.configure(Vector3i(8,8,1),2)
	limited.deposit(Vector3i(4,4,0),1.0)
	var prior: Dictionary = limited.checkpoint()
	limited.begin_step(fractions)
	if limited.advance(10)["status"] != "capacity_or_overflow" or limited.checkpoint() != prior:
		quit(1)
		return
	limited.begin_step(PackedFloat64Array([0,0,0,0,0,0]))
	if _finish(limited,1).is_empty() or limited.total() != 1.0 or limited.withdraw(Vector3i(4,4,0),1.0) != 1.0 or limited.active() != 0:
		quit(1)
		return
	limited.deposit(Vector3i.ZERO,1.0)
	limited.deposit(Vector3i(1,0,0),2.0)
	limited.withdraw(Vector3i.ZERO,1.0)
	limited.deposit(Vector3i(2,0,0),3.0)
	if limited.active() != 2 or limited.total() != 5.0 or limited.sample(Vector3i.ZERO) != 0.0:
		quit(1)
		return
	print("DEVTOOLS_ACTIVE_FIELD_OK")
	quit(0)
