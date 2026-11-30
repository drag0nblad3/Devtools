extends RefCounted
## Finite-grid active-cell transport with direct packed indexing.
## Work budget includes deferred clearing of the old unpublished buffer.
var _shape: Vector3i
var _capacity: int = 0
var _data := PackedFloat64Array()
var _next := PackedFloat64Array()
var _slots := PackedInt32Array()
var _next_slots := PackedInt32Array()
var _active := PackedInt32Array()
var _next_active := PackedInt32Array()
var _dirty := PackedInt32Array()
var _dirty_cursor: int = 0
var _walls := PackedByteArray()
var _blocked: Dictionary = {}
var _cursor: int = -1
var _fractions := PackedFloat64Array()
var _directions := PackedInt32Array()
var _survival: float = 1.0
var revision: int = 0

func configure(shape: Vector3i, capacity: int = 100000) -> bool:
	if _cursor >= 0 or shape.x < 1 or shape.y < 1 or shape.z < 1 or shape.x > 2000000 or shape.y > 2000000 or shape.z > 2000000 or shape.x*shape.y*shape.z > 2000000 or capacity < 1 or capacity > 2000000:
		return false
	_shape = shape
	var n: int = shape.x*shape.y*shape.z
	_capacity = mini(capacity,n)
	_data.resize(n)
	_data.fill(0.0)
	_next.resize(n)
	_next.fill(0.0)
	_slots.resize(n)
	_slots.fill(0)
	_next_slots.resize(n)
	_next_slots.fill(0)
	_walls.resize(n)
	_walls.fill(0)
	_active.clear()
	_next_active.clear()
	_dirty.clear()
	_dirty_cursor = 0
	_blocked.clear()
	revision += 1
	return true

func _index(p: Vector3i) -> int:
	if p.x < 0 or p.y < 0 or p.z < 0 or p.x >= _shape.x or p.y >= _shape.y or p.z >= _shape.z:
		return -1
	return p.x+_shape.x*(p.y+_shape.y*p.z)

func sample(p: Vector3i) -> float:
	var i: int = _index(p)
	return _data[i] if i >= 0 else NAN

func active() -> int:
	return _active.size()

func total() -> float:
	var mass: float = 0.0
	for i: int in _active:
		mass += _data[i]
	return mass

func set_blocked(p: Vector3i, blocked: bool = true) -> bool:
	var i: int = _index(p)
	if _cursor >= 0 or i < 0 or (blocked and _data[i] > 0.0):
		return false
	if int(blocked) != _walls[i]:
		_walls[i] = int(blocked)
		if blocked:
			_blocked[i] = true
		else:
			_blocked.erase(i)
		revision += 1
	return true

func deposit(p: Vector3i, amount: float) -> bool:
	var i: int = _index(p)
	if _cursor >= 0 or i < 0 or _walls[i] != 0 or not is_finite(amount) or amount < 0.0:
		return false
	if amount == 0.0:
		return true
	var value: float = _data[i]+amount
	if not is_finite(value) or (_slots[i] == 0 and _active.size() >= _capacity):
		return false
	if _slots[i] == 0:
		_active.append(i)
		_slots[i] = _active.size()
	_data[i] = value
	revision += 1
	return true

func withdraw(p: Vector3i, amount: float) -> float:
	var i: int = _index(p)
	if _cursor >= 0 or i < 0 or not is_finite(amount) or amount < 0.0:
		return NAN
	var taken: float = minf(_data[i],amount)
	if taken > 0.0:
		_data[i] -= taken
		if _data[i] == 0.0:
			var slot: int = _slots[i]-1
			var last: int = _active[_active.size()-1]
			_active[slot] = last
			_slots[last] = slot+1
			_active.resize(_active.size()-1)
			_slots[i] = 0
		revision += 1
	return taken

func begin_step(fractions: PackedFloat64Array, decay: float = 0.0) -> bool:
	if _capacity == 0 or _cursor >= 0 or fractions.size() != 6 or not is_finite(decay) or decay < 0.0 or decay > 1.0:
		return false
	var sum: float = 0.0
	for f: float in fractions:
		if not is_finite(f) or f < 0.0:
			return false
		sum += f
	if sum > 1.0:
		return false
	_fractions = fractions.duplicate()
	_survival = 1.0-decay
	_directions.clear()
	for j: int in range(6):
		if _fractions[j] > 0.0:
			_directions.append(j)
	_cursor = 0
	return true

func cancel_step() -> bool:
	if _cursor < 0:
		return false
	# Cleaning an old buffer can be interrupted. If transport started, its
	# partial writes become the next deferred cleanup list instead.
	if not _next_active.is_empty():
		_dirty = _next_active
		_dirty_cursor = 0
		_next_active = PackedInt32Array()
	_cursor = -1
	return true

func _accumulate(i: int, amount: float) -> bool:
	if amount == 0.0:
		return true
	if _next_slots[i] == 0:
		if _next_active.size() >= _capacity:
			return false
		_next_active.append(i)
		_next_slots[i] = _next_active.size()
	var value: float = _next[i]+amount
	if not is_finite(value):
		return false
	_next[i] = value
	return true

func advance(budget: int) -> Dictionary:
	if _cursor < 0 or budget < 1:
		return {"status":"invalid","used":0}
	var used: int = 0
	while used < budget and _dirty_cursor < _dirty.size():
		var i: int = _dirty[_dirty_cursor]
		_next[i] = 0.0
		_next_slots[i] = 0
		_dirty_cursor += 1
		used += 1
	var cleaned: int = used
	if _dirty_cursor == _dirty.size():
		_dirty = PackedInt32Array()
		_dirty_cursor = 0
	var w: int = _shape.x
	var h: int = _shape.y
	var plane: int = w*h
	var offsets := PackedInt32Array([1,-1,w,-w,plane,-plane])
	while used < budget and _cursor < _active.size():
		var i: int = _active[_cursor]
		var mass: float = _data[i]
		var x: int = i%w
		var y: int = (i/w)%h
		var z: int = i/plane
		var mask: int = (1 if x+1<w else 0)|(2 if x>0 else 0)|(4 if y+1<h else 0)|(8 if y>0 else 0)|(16 if z+1<_shape.z else 0)|(32 if z>0 else 0)
		var sent: float = 0.0
		used += 1
		_cursor += 1
		for j: int in _directions:
			if (mask & (1<<j)) != 0:
				var n: int = i+offsets[j]
				if _walls[n] == 0:
					sent += _fractions[j]
					if not _accumulate(n,mass*_fractions[j]*_survival):
						cancel_step()
						return {"status":"capacity_or_overflow","used":used,"cleaned":cleaned,"source_visits":used-cleaned}
		if not _accumulate(i,mass*maxf(0.0,1.0-sent)*_survival):
			cancel_step()
			return {"status":"capacity_or_overflow","used":used,"cleaned":cleaned,"source_visits":used-cleaned}
	var remaining: int = _dirty.size()-_dirty_cursor+_active.size()-_cursor
	if remaining > 0:
		return {"status":"pending","used":used,"cleaned":cleaned,"source_visits":used-cleaned,"remaining":remaining}
	# Publish with constant-time buffer swaps. Old source cells are cleared
	# on the next step under the same work budget, never during publication.
	var data_swap: PackedFloat64Array = _data
	_data = _next
	_next = data_swap
	var slot_swap: PackedInt32Array = _slots
	_slots = _next_slots
	_next_slots = slot_swap
	_dirty = _active
	_dirty_cursor = 0
	_active = _next_active
	_next_active = PackedInt32Array()
	_cursor = -1
	revision += 1
	return {"status":"complete","used":used,"cleaned":cleaned,"source_visits":used-cleaned,"remaining":0,"active":_active.size()}

func checkpoint() -> Dictionary:
	if _cursor >= 0 or _capacity == 0:
		return {}
	var values := PackedFloat64Array()
	values.resize(_active.size())
	for j: int in range(_active.size()):
		values[j] = _data[_active[j]]
	var walls := PackedInt32Array()
	for i: int in _blocked:
		walls.append(i)
	walls.sort()
	return {"version":1,"backend":"packed-active","shape":_shape,"capacity":_capacity,"revision":revision,"ids":_active.duplicate(),"values":values,"walls":walls}

func restore_checkpoint(data: Dictionary) -> bool:
	if _cursor >= 0 or data.get("version") != 1 or data.get("backend") != "packed-active" or not data.get("shape") is Vector3i or not data.get("capacity") is int or not data.get("revision") is int or data["revision"] < 1 or not data.get("ids") is PackedInt32Array or not data.get("values") is PackedFloat64Array or not data.get("walls") is PackedInt32Array:
		return false
	var shape: Vector3i = data["shape"]
	var cap: int = data["capacity"]
	if shape.x < 1 or shape.y < 1 or shape.z < 1 or shape.x > 2000000 or shape.y > 2000000 or shape.z > 2000000 or shape.x*shape.y*shape.z > 2000000:
		return false
	var n: int = shape.x*shape.y*shape.z
	var ids: PackedInt32Array = data["ids"]
	var values: PackedFloat64Array = data["values"]
	var walls: PackedInt32Array = data["walls"]
	if cap < 1 or cap > n or ids.size() > cap or ids.size() != values.size() or walls.size() > n:
		return false
	var seen: Dictionary = {}
	for i: int in walls:
		if i < 0 or i >= n or seen.has(i):
			return false
		seen[i] = true
	for j: int in range(ids.size()):
		var i: int = ids[j]
		if i < 0 or i >= n or seen.has(i) or not is_finite(values[j]) or values[j] <= 0.0:
			return false
		seen[i] = true
	if not configure(shape,cap):
		return false
	for i: int in walls:
		_walls[i] = 1
		_blocked[i] = true
	_active = ids.duplicate()
	for j: int in range(ids.size()):
		_data[ids[j]] = values[j]
		_slots[ids[j]] = j+1
	revision = data["revision"]
	return true
