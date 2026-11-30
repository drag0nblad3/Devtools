extends RefCounted
## Stable, face-connected diffusion; publish only a fully completed field step.
var _shape: Vector3i
var _data := PackedFloat64Array()
var _next := PackedFloat64Array()
var _solid := PackedByteArray()
var _edges := PackedByteArray()
var _cursor: int = -1
var _coefficients: Vector3
var _retained := PackedFloat64Array()
var _enabled_mask: int = 0
var _decay: float = 0.0
var revision: int = 0

func configure(shape: Vector3i, blocked: Array[Vector3i] = []) -> bool:
	if _cursor >= 0 or shape.x < 1 or shape.y < 1 or shape.z < 1 or shape.x > 2000000 or shape.y > 2000000 or shape.z > 2000000 or shape.x * shape.y * shape.z > 2000000:
		return false
	for p: Vector3i in blocked:
		if p.x < 0 or p.y < 0 or p.z < 0 or p.x >= shape.x or p.y >= shape.y or p.z >= shape.z:
			return false
	_shape = shape
	var n: int = shape.x * shape.y * shape.z
	_data.resize(n)
	_data.fill(0.0)
	_next.resize(n)
	_next.fill(0.0)
	_solid.resize(n)
	_solid.fill(0)
	_edges.resize(n)
	_edges.fill(0)
	for p: Vector3i in blocked:
		_solid[_index(p)] = 1
	var plane: int = shape.x * shape.y
	for z: int in range(shape.z):
		for y: int in range(shape.y):
			for x: int in range(shape.x):
				var i: int = x + shape.x * y + plane * z
				if _solid[i] != 0:
					continue
				if x + 1 < shape.x and _solid[i + 1] == 0:
					_edges[i] |= 1
					_edges[i+1] |= 2
				if y + 1 < shape.y and _solid[i + shape.x] == 0:
					_edges[i] |= 4
					_edges[i+shape.x] |= 8
				if z + 1 < shape.z and _solid[i + plane] == 0:
					_edges[i] |= 16
					_edges[i+plane] |= 32
	revision += 1
	return true

func _index(p: Vector3i) -> int:
	if p.x < 0 or p.y < 0 or p.z < 0 or p.x >= _shape.x or p.y >= _shape.y or p.z >= _shape.z:
		return -1
	return p.x + _shape.x * (p.y + _shape.y * p.z)

func sample(p: Vector3i) -> float:
	var i: int = _index(p)
	return _data[i] if i >= 0 else NAN

func deposit(p: Vector3i, amount: float) -> bool:
	var i: int = _index(p)
	if _cursor >= 0 or i < 0 or _solid[i] != 0 or not is_finite(amount) or amount < 0.0 or not is_finite(_data[i] + amount):
		return false
	_data[i] += amount
	if amount > 0.0:
		revision += 1
	return true

func withdraw(p: Vector3i, amount: float) -> float:
	var i: int = _index(p)
	if _cursor >= 0 or i < 0 or not is_finite(amount) or amount < 0.0:
		return NAN
	var removed: float = minf(amount, _data[i])
	_data[i] -= removed
	if removed > 0.0:
		revision += 1
	return removed

func total() -> float:
	var sum: float = 0.0
	for v: float in _data:
		sum += v
	return sum

func snapshot() -> PackedFloat64Array:
	return _data.duplicate()

func begin_step(coefficients: Vector3, decay: float = 0.0) -> bool:
	if _data.is_empty() or _cursor >= 0 or not coefficients.is_finite() or coefficients.x < 0.0 or coefficients.y < 0.0 or coefficients.z < 0.0 or 2.0 * (coefficients.x + coefficients.y + coefficients.z) > 1.0 or not is_finite(decay) or decay < 0.0 or decay > 1.0:
		return false
	_coefficients = coefficients
	_enabled_mask = (3 if coefficients.x > 0.0 else 0) | (12 if coefficients.y > 0.0 else 0) | (48 if coefficients.z > 0.0 else 0)
	# Only 64 possible neighbor masks. Preserve the original summation order.
	_retained.resize(64)
	for mask: int in range(64):
		var outgoing: float = 0.0
		if (mask & 1) != 0:
			outgoing += coefficients.x
		if (mask & 2) != 0:
			outgoing += coefficients.x
		if (mask & 4) != 0:
			outgoing += coefficients.y
		if (mask & 8) != 0:
			outgoing += coefficients.y
		if (mask & 16) != 0:
			outgoing += coefficients.z
		if (mask & 32) != 0:
			outgoing += coefficients.z
		_retained[mask] = maxf(0.0,1.0-outgoing)
	_decay = decay
	_cursor = 0
	return true

func cancel_step() -> bool:
	if _cursor < 0:
		return false
	_cursor = -1
	return true

func advance(budget: int) -> Dictionary:
	if _cursor < 0 or budget < 1:
		return {"status":"invalid","used":0}
	var w: int = _shape.x
	var plane: int = w * _shape.y
	var a: Vector3 = _coefficients
	var used: int = mini(budget, _data.size() - _cursor)
	var end: int = _cursor + used
	for i: int in range(_cursor, end):
		if _solid[i] != 0:
			_next[i] = 0.0
			continue
		var incoming: float = 0.0
		var mask: int = _edges[i] & _enabled_mask
		if (mask & 1) != 0:
			incoming += _data[i+1]*a.x
		if (mask & 2) != 0:
			incoming += _data[i-1]*a.x
		if (mask & 4) != 0:
			incoming += _data[i+w]*a.y
		if (mask & 8) != 0:
			incoming += _data[i-w]*a.y
		if (mask & 16) != 0:
			incoming += _data[i+plane]*a.z
		if (mask & 32) != 0:
			incoming += _data[i-plane]*a.z
		var value: float = (incoming+_data[i]*_retained[mask])*(1.0-_decay)
		if not is_finite(value):
			_cursor = -1
			return {"status":"overflow","used":i - (end - used) + 1}
		_next[i] = value
	_cursor = end
	if _cursor < _data.size():
		return {"status":"pending","used":used,"remaining":_data.size() - _cursor}
	var swap: PackedFloat64Array = _data
	_data = _next
	_next = swap
	_cursor = -1
	revision += 1
	return {"status":"complete","used":used,"remaining":0}

## Exact completed state only. Connectivity is derived from walls on restore.
func checkpoint() -> Dictionary:
	if _cursor >= 0 or _data.is_empty():
		return {}
	var walls := PackedInt32Array()
	for i: int in range(_solid.size()):
		if _solid[i] != 0:
			walls.append(i)
	return {"version":1,"backend":"dense","shape":_shape,"revision":revision,"values":_data.duplicate(),"walls":walls}

func restore_checkpoint(saved: Dictionary) -> bool:
	if _cursor >= 0 or saved.get("version") != 1 or saved.get("backend") != "dense" or not saved.get("shape") is Vector3i or not saved.get("revision") is int or saved["revision"] < 1 or not saved.get("values") is PackedFloat64Array or not saved.get("walls") is PackedInt32Array:
		return false
	var shape: Vector3i = saved["shape"]
	if shape.x < 1 or shape.y < 1 or shape.z < 1 or shape.x > 2000000 or shape.y > 2000000 or shape.z > 2000000 or shape.x*shape.y*shape.z > 2000000:
		return false
	var n: int = shape.x*shape.y*shape.z
	var values: PackedFloat64Array = saved["values"]
	var walls: PackedInt32Array = saved["walls"]
	if values.size() != n or walls.size() > n:
		return false
	for value: float in values:
		if not is_finite(value) or value < 0.0:
			return false
	var blocked: Array[Vector3i] = []
	var seen: Dictionary = {}
	for i: int in walls:
		if i < 0 or i >= n or seen.has(i) or values[i] != 0.0:
			return false
		seen[i] = true
		blocked.append(Vector3i(i%shape.x,(i/shape.x)%shape.y,i/(shape.x*shape.y)))
	if not configure(shape,blocked):
		return false
	_data = values.duplicate()
	revision = saved["revision"]
	return true
