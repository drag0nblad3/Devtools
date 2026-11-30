extends RefCounted
## Conservative directional transport, active-cell work only. Main-thread API.
var _shape: Vector3i
var _capacity: int = 0
var _values: Dictionary = {}
var _walls: Dictionary = {}
var _next: Dictionary = {}
var _keys: Array = []
var _cursor: int = -1
var _fractions := PackedFloat64Array()
var _survival: float = 1.0
var _enabled := PackedInt32Array()
const DIRECTIONS = [Vector3i(1,0,0),Vector3i(-1,0,0),Vector3i(0,1,0),Vector3i(0,-1,0),Vector3i(0,0,1),Vector3i(0,0,-1)]
var revision: int = 0

func configure(shape: Vector3i, capacity: int = 100000) -> bool:
	if _cursor >= 0 or shape.x < 1 or shape.y < 1 or shape.z < 1 or shape.x > 1000000 or shape.y > 1000000 or shape.z > 1000000 or capacity < 1 or capacity > 2000000:
		return false
	_shape = shape
	_capacity = capacity
	_values.clear()
	_walls.clear()
	revision += 1
	return true

func _inside(p: Vector3i) -> bool:
	return p.x >= 0 and p.y >= 0 and p.z >= 0 and p.x < _shape.x and p.y < _shape.y and p.z < _shape.z

func sample(p: Vector3i) -> float:
	return float(_values.get(p,0.0)) if _inside(p) else NAN

func active() -> int:
	return _values.size()

func total() -> float:
	var sum: float = 0.0
	for v: float in _values.values():
		sum += v
	return sum

func set_blocked(p: Vector3i, blocked: bool = true) -> bool:
	if _cursor >= 0 or not _inside(p) or (blocked and _values.has(p)):
		return false
	if blocked != _walls.has(p):
		if blocked:
			_walls[p] = true
		else:
			_walls.erase(p)
		revision += 1
	return true

func deposit(p: Vector3i, amount: float) -> bool:
	if _cursor >= 0 or not _inside(p) or _walls.has(p) or not is_finite(amount) or amount < 0.0:
		return false
	if amount == 0.0:
		return true
	var value: float = float(_values.get(p,0.0))+amount
	if not is_finite(value) or (not _values.has(p) and _values.size() >= _capacity):
		return false
	_values[p] = value
	revision += 1
	return true

func withdraw(p: Vector3i, amount: float) -> float:
	if _cursor >= 0 or not _inside(p) or not is_finite(amount) or amount < 0.0:
		return NAN
	var old: float = _values.get(p,0.0)
	var taken: float = minf(old,amount)
	if taken > 0.0:
		if taken == old:
			_values.erase(p)
		else:
			_values[p] = old-taken
		revision += 1
	return taken

func begin_step(fractions: PackedFloat64Array, decay: float = 0.0) -> bool:
	if _capacity == 0 or _cursor >= 0 or fractions.size() != 6 or not is_finite(decay) or decay < 0.0 or decay > 1.0:
		return false
	var sum: float = 0.0
	for x: float in fractions:
		if not is_finite(x) or x < 0.0:
			return false
		sum += x
	if sum > 1.0:
		return false
	_fractions = fractions.duplicate()
	_survival = 1.0-decay
	_enabled.clear()
	for j: int in range(6):
		if _fractions[j] > 0.0:
			_enabled.append(j)
	_keys = _values.keys()
	_next = {}
	_cursor = 0
	return true

func cancel_step() -> bool:
	if _cursor < 0:
		return false
	_cursor = -1
	_keys.clear()
	_next.clear()
	return true

func _accumulate(p: Vector3i, amount: float) -> bool:
	if amount == 0.0:
		return true
	if _next.size() >= _capacity and not _next.has(p):
		return false
	var value: float = float(_next.get(p,0.0))+amount
	if not is_finite(value):
		return false
	_next[p] = value
	return true

func advance(budget: int) -> Dictionary:
	if _cursor < 0 or budget < 1:
		return {"status":"invalid","used":0}
	var has_walls: bool = not _walls.is_empty()
	var used: int = 0
	while used < budget and _cursor < _keys.size():
		var p: Vector3i = _keys[_cursor]
		var mass: float = _values[p]
		var sent: float = 0.0
		used += 1
		_cursor += 1
		for j: int in _enabled:
			var n: Vector3i = p+DIRECTIONS[j]
			if _inside(n) and (not has_walls or not _walls.has(n)):
				sent += _fractions[j]
				if not _accumulate(n,mass*_fractions[j]*_survival):
					cancel_step()
					return {"status":"capacity_or_overflow","used":used}
		if not _accumulate(p,mass*maxf(0.0,1.0-sent)*_survival):
			cancel_step()
			return {"status":"capacity_or_overflow","used":used}
	if _cursor < _keys.size():
		return {"status":"pending","used":used,"remaining":_keys.size()-_cursor}
	_values = _next
	_next = {}
	_keys.clear()
	_cursor = -1
	revision += 1
	return {"status":"complete","used":used,"remaining":0,"active":_values.size()}

func checkpoint() -> Dictionary:
	if _cursor >= 0 or _capacity == 0:
		return {}
	return {"version":1,"shape":_shape,"capacity":_capacity,"revision":revision,"values":_values.duplicate(),"walls":_walls.duplicate()}

func restore_checkpoint(data: Dictionary) -> bool:
	if data.get("version") != 1 or not data.get("shape") is Vector3i or not data.get("capacity") is int or not data.get("revision") is int or data["revision"] < 1 or not data.get("values") is Dictionary or not data.get("walls") is Dictionary:
		return false
	var shape: Vector3i = data["shape"]
	var cap: int = data["capacity"]
	if shape.x < 1 or shape.y < 1 or shape.z < 1 or shape.x > 1000000 or shape.y > 1000000 or shape.z > 1000000 or cap < 1 or cap > 2000000 or data["values"].size() > cap:
		return false
	for p: Variant in data["walls"]:
		if not p is Vector3i or p.x < 0 or p.y < 0 or p.z < 0 or p.x >= shape.x or p.y >= shape.y or p.z >= shape.z or data["walls"][p] != true:
			return false
	for p: Variant in data["values"]:
		var v: Variant = data["values"][p]
		if not p is Vector3i or p.x < 0 or p.y < 0 or p.z < 0 or p.x >= shape.x or p.y >= shape.y or p.z >= shape.z or data["walls"].has(p) or not (v is int or v is float) or not is_finite(float(v)) or v <= 0:
			return false
	_shape = shape
	_capacity = cap
	_values = data["values"].duplicate()
	_walls = data["walls"].duplicate()
	_next = {}
	_keys.clear()
	_cursor = -1
	revision = data["revision"]
	return true
