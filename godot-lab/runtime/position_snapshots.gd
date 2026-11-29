extends RefCounted
## Main-thread presentation bridge. Stable IDs match snapshots; no physics authority.
var _previous: Dictionary = {}
var _current: Dictionary = {}
var _previous_tick: int = -1
var _current_tick: int = -1
var _capacity: int

func _init(capacity: int = 100000) -> void:
	_capacity = clampi(capacity,1,1000000)

func publish(tick: int, ids: PackedInt64Array, positions: PackedVector3Array) -> bool:
	if tick < 0 or tick <= _current_tick or ids.size() != positions.size() or ids.size() > _capacity:
		return false
	var candidate: Dictionary = {}
	for i: int in range(ids.size()):
		if ids[i] < 1 or candidate.has(ids[i]) or not positions[i].is_finite():
			return false
		candidate[ids[i]] = positions[i]
	_previous = _current
	_previous_tick = _current_tick
	_current = candidate
	_current_tick = tick
	return true

func sample(id: int, alpha: float) -> Variant:
	if not is_finite(alpha) or not _current.has(id):
		return null
	var current: Vector3 = _current[id]
	if not _previous.has(id):
		return current
	var previous: Vector3 = _previous[id]
	return previous.lerp(current,clampf(alpha,0.0,1.0))

func sample_batch(ids: PackedInt64Array, alpha: float) -> Dictionary:
	if not is_finite(alpha) or ids.size() > _capacity:
		return {"status":"invalid"}
	var present := PackedInt64Array()
	var positions := PackedVector3Array()
	for id: int in ids:
		var v: Variant = sample(id,alpha)
		if v != null:
			present.append(id)
			positions.append(v)
	return {"status":"complete","ids":present,"positions":positions,"previous_tick":_previous_tick,"current_tick":_current_tick}

func ticks() -> Vector2i:
	# Small convenience for display; authoritative tick values are in sample_batch.
	return Vector2i(_previous_tick,_current_tick)

func clear() -> void:
	_previous = {}
	_current = {}
	_previous_tick = -1
	_current_tick = -1
