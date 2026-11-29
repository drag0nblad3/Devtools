extends RefCounted
## Immutable by contract; keep packed arrays internal and never mutate after construction.
## CSR adjacency preserves original edge IDs and insertion order.
var valid: bool = false
var revision: int
var _positions: PackedVector3Array
var _from: PackedInt32Array
var _to: PackedInt32Array
var _cost: PackedFloat64Array
var _offsets: PackedInt32Array
var _edge_ids: PackedInt32Array
var _scale: float = 0.0

func _init(positions: PackedVector3Array, sources: PackedInt32Array, destinations: PackedInt32Array, costs: PackedFloat64Array, world_revision: int = 0) -> void:
	revision = world_revision
	var n: int = positions.size()
	var m: int = sources.size()
	if n < 1 or n > 200000 or m > 2000000 or m != destinations.size() or m != costs.size() or revision < 0:
		return
	for p: Vector3 in positions:
		if not p.is_finite():
			return
	_positions = positions.duplicate()
	_from = sources.duplicate()
	_to = destinations.duplicate()
	_cost = costs.duplicate()
	_offsets.resize(n + 1)
	_offsets.fill(0)
	var scale_value: float = INF
	for i: int in m:
		var a: int = _from[i]
		var b: int = _to[i]
		if a < 0 or a >= n or b < 0 or b >= n or a == b or not is_finite(_cost[i]) or _cost[i] <= 0.0 or _cost[i] > 1.0e12:
			return
		_offsets[a + 1] += 1
		var distance: float = _positions[a].distance_to(_positions[b])
		if not is_finite(distance):
			return
		if distance > 0.0:
			scale_value = minf(scale_value, _cost[i] / distance)
	for i: int in range(1, n + 1):
		_offsets[i] += _offsets[i - 1]
	var cursor: PackedInt32Array = _offsets.duplicate()
	_edge_ids.resize(m)
	for i: int in m:
		var a: int = _from[i]
		_edge_ids[cursor[a]] = i
		cursor[a] += 1
	_scale = scale_value if is_finite(scale_value) else 0.0
	valid = true

func node_count() -> int:
	return _positions.size() if valid else 0

func edge_count() -> int:
	return _edge_ids.size() if valid else 0
