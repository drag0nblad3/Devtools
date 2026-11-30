extends SceneTree
const Field = preload("res://runtime/scalar_field.gd")

# Direct coordinate-based oracle, deliberately independent of packed edge masks.
func _oracle() -> bool:
	var rng := RandomNumberGenerator.new()
	rng.seed = 183
	for shape: Vector3i in [Vector3i(1,1,1),Vector3i(1,5,2),Vector3i(6,1,3),Vector3i(4,5,1),Vector3i(5,4,3)]:
		var blocked: Array[Vector3i] = []
		var current: Dictionary = {}
		for z: int in range(shape.z):
			for y: int in range(shape.y):
				for x: int in range(shape.x):
					var p := Vector3i(x,y,z)
					if rng.randi_range(0,4) == 0:
						blocked.append(p)
					else:
						current[p] = float(rng.randi_range(0,8))*0.125
		var f := Field.new()
		if not f.configure(shape,blocked):
			return false
		for p: Vector3i in current:
			if not f.deposit(p,current[p]):
				return false
		var directions: Array[Vector3i] = [Vector3i(1,0,0),Vector3i(-1,0,0),Vector3i(0,1,0),Vector3i(0,-1,0),Vector3i(0,0,1),Vector3i(0,0,-1)]
		for coeff: Vector3 in [Vector3.ZERO,Vector3(0.125,0.0,0.0625),Vector3(0.08,0.12,0.1),Vector3(0,0.25,0)]:
			var next: Dictionary = {}
			for p: Vector3i in current:
				var incoming: float = 0.0
				var outgoing: float = 0.0
				for k: int in range(6):
					var n: Vector3i = p+directions[k]
					if current.has(n):
						var a: float = coeff[k/2]
						incoming += float(current[n])*a
						outgoing += a
				next[p] = (incoming+float(current[p])*maxf(0.0,1.0-outgoing))*0.875
			if not f.begin_step(coeff,0.125):
				return false
			while true:
				var r: Dictionary = f.advance(7)
				if r["status"] == "complete":
					break
				if r["status"] != "pending":
					return false
			for p: Vector3i in next:
				if f.sample(p) != next[p]:
					push_error("dense connectivity/weight oracle mismatch at "+str(p))
					return false
			for p: Vector3i in blocked:
				if f.sample(p) != 0.0:
					return false
			current = next
	return true

func _initialize() -> void:
	if not _oracle():
		quit(1)
		return
	var f := Field.new()
	var blocked: Array[Vector3i] = [Vector3i(2,0,0),Vector3i(2,1,0),Vector3i(2,0,1),Vector3i(2,1,1)]
	if not f.configure(Vector3i(4,2,2),blocked) or not f.deposit(Vector3i.ZERO,10.0):
		push_error("field setup failed")
		quit(1)
		return
	var a := f.snapshot()
	if not f.begin_step(Vector3(0.1,0.1,0.1),0.2) or f.advance(3)["status"] != "pending" or f.snapshot() != a or f.deposit(Vector3i.ZERO,1.0):
		push_error("partial step exposed or changed state")
		quit(1)
		return
	if not f.cancel_step() or f.snapshot() != a or not f.begin_step(Vector3(0.1,0.1,0.1),0.2):
		push_error("cancel failed")
		quit(1)
		return
	var used: int = 0
	for i: int in range(6):
		var r: Dictionary = f.advance(3)
		used += r["used"]
		if r["used"] > 3 or (i < 5 and r["status"] != "pending") or (i == 5 and r["status"] != "complete"):
			push_error("slice accounting failed")
			quit(1)
			return
	if used != 16 or absf(f.total()-8.0) > 0.00001 or absf(f.sample(Vector3i(0,0,1))-0.8) > 0.00001 or f.sample(Vector3i(3,0,0)) != 0.0 or f.begin_step(Vector3(0.5,0.5,0.5)):
		push_error("field mass, boundary or coefficient failed")
		quit(1)
		return
	for i: int in range(50):
		if not f.begin_step(Vector3(0.1,0.1,0.1)) or f.advance(16)["status"] != "complete":
			push_error("repeated diffusion failed")
			quit(1)
			return
	if absf(f.total()-8.0) > 0.00001 or f.sample(Vector3i(3,1,1)) != 0.0:
		push_error("wall leak or mass error")
		quit(1)
		return
	var saved: Dictionary = f.checkpoint()
	var restored := Field.new()
	if not restored.restore_checkpoint(bytes_to_var(var_to_bytes(saved))) or restored.checkpoint() != saved:
		push_error("dense checkpoint roundtrip failed")
		quit(1)
		return
	var bad: Dictionary = saved.duplicate(true)
	var values: PackedFloat64Array = bad["values"]
	values[2] = 1.0
	bad["values"] = values
	if restored.restore_checkpoint(bad) or restored.checkpoint() != saved:
		push_error("dense invalid restore was not atomic")
		quit(1)
		return
	for model: RefCounted in [f,restored]:
		if not model.begin_step(Vector3(0.125,0.0,0.125),0.0625) or not model.checkpoint().is_empty() or model.restore_checkpoint(saved):
			quit(1)
			return
		while true:
			var result: Dictionary = model.advance(5)
			if result["status"] == "complete":
				break
			if result["status"] != "pending":
				quit(1)
				return
	if f.checkpoint() != restored.checkpoint():
		push_error("dense checkpoint continuation mismatch")
		quit(1)
		return
	print("DEVTOOLS_SCALAR_FIELD_OK cells=16 slice=3 mass=",f.total()," checkpoint=verified")
	quit(0)
