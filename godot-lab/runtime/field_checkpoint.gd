extends RefCounted
## Convert validated completed-state checkpoints; never mutate the live source.
const Dense = preload("res://runtime/scalar_field.gd")
const Sparse = preload("res://runtime/sparse_field.gd")
const Active = preload("res://runtime/active_field.gd")
const MAX_CELLS: int = 2000000

static func convert(saved: Dictionary, target: String, capacity: int = 0) -> Dictionary:
	if target not in ["dense","sparse","packed-active"] or capacity < 0 or capacity > MAX_CELLS or not saved.get("shape") is Vector3i:
		return {}
	var shape: Vector3i = saved["shape"]
	if shape.x < 1 or shape.y < 1 or shape.z < 1 or shape.x > 1000000 or shape.y > 1000000 or shape.z > 1000000:
		return {}
	var size: int = shape.x*shape.y*shape.z
	var source: String = str(saved.get("backend","sparse"))
	if source not in ["dense","sparse","packed-active"] or ((target != "sparse" or source != "sparse") and size > MAX_CELLS):
		return {}
	# Reuse each authoritative checkpoint validator rather than duplicate it.
	var validator: RefCounted = Dense.new() if source == "dense" else (Sparse.new() if source == "sparse" else Active.new())
	if not validator.restore_checkpoint(saved):
		return {}
	var clean: Dictionary = validator.checkpoint()
	var values: Dictionary = {}
	var walls: Dictionary = {}
	if source == "sparse":
		for p: Vector3i in clean["values"]:
			values[_index(p,shape)] = float(clean["values"][p])
		for p: Vector3i in clean["walls"]:
			walls[_index(p,shape)] = true
	else:
		for id: int in clean["walls"]:
			walls[id] = true
		if source == "dense":
			var data: PackedFloat64Array = clean["values"]
			for id: int in range(data.size()):
				if data[id] > 0.0:
					values[id] = data[id]
		else:
			var ids: PackedInt32Array = clean["ids"]
			var data: PackedFloat64Array = clean["values"]
			for j: int in range(ids.size()):
				values[ids[j]] = data[j]
	var cap: int = capacity if capacity > 0 else int(clean.get("capacity",mini(size,MAX_CELLS)))
	if target == "packed-active":
		cap = mini(cap,size)
	if target != "dense" and (cap < 1 or cap < values.size()):
		return {}
	if target == "sparse":
		var sparse_values: Dictionary = {}
		var sparse_walls: Dictionary = {}
		for id: int in values:
			sparse_values[_point(id,shape)] = values[id]
		for id: int in walls:
			sparse_walls[_point(id,shape)] = true
		return {"version":1,"shape":shape,"revision":clean["revision"],"capacity":cap,"values":sparse_values,"walls":sparse_walls}
	var wall_ids := PackedInt32Array()
	for id: int in walls:
		wall_ids.append(id)
	wall_ids.sort()
	if target == "dense":
		var dense := PackedFloat64Array()
		dense.resize(size)
		dense.fill(0.0)
		for id: int in values:
			dense[id] = values[id]
		return {"version":1,"backend":"dense","shape":shape,"revision":clean["revision"],"values":dense,"walls":wall_ids}
	var active_ids := PackedInt32Array()
	var active_values := PackedFloat64Array()
	for id: int in values:
		active_ids.append(id)
		active_values.append(values[id])
	return {"version":1,"backend":"packed-active","shape":shape,"revision":clean["revision"],"capacity":cap,"ids":active_ids,"values":active_values,"walls":wall_ids}

static func _index(p: Vector3i, shape: Vector3i) -> int:
	return p.x+shape.x*(p.y+shape.y*p.z)

static func _point(id: int, shape: Vector3i) -> Vector3i:
	return Vector3i(id%shape.x,(id/shape.x)%shape.y,id/(shape.x*shape.y))
