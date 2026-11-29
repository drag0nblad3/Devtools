extends RefCounted
## Resumable directed graph A*. Positions only inform an admissible heuristic.
## Use explicit edge IDs for traversals; no implicit adjacency between floors.
var status: String = "pending"
var expanded: int = 0
var stale: int = 0
var _positions: PackedVector3Array
var _from: PackedInt32Array
var _to: PackedInt32Array
var _cost: PackedFloat64Array
var _out: Array[PackedInt32Array] = []
var _g := PackedFloat64Array()
var _parent := PackedInt32Array()
var _heap: Array[Array] = []
var _serial: int = 0
var _scale: float = INF
var _weight: float
var _start: int
var _goal: int
var _limit: int

func _init(positions: PackedVector3Array, from: PackedInt32Array, to: PackedInt32Array, cost: PackedFloat64Array, start: int, goal: int, weight: float = 1.0, limit: int = -1) -> void:
	var n: int = positions.size()
	if n < 1 or n > 200000 or from.size() > 2000000 or from.size() != to.size() or to.size() != cost.size() or start < 0 or start >= n or goal < 0 or goal >= n or not is_finite(weight) or weight < 0.0 or weight > 5.0 or limit < -1:
		status = "invalid"
		return
	_positions = positions.duplicate()
	_from = from.duplicate()
	_to = to.duplicate()
	_cost = cost.duplicate()
	_start = start
	_goal = goal
	_weight = weight
	_limit = limit
	for p: Vector3 in positions:
		if not p.is_finite():
			status = "invalid"
			return
		_out.append(PackedInt32Array())
	for i: int in _from.size():
		var a: int = _from[i]
		var b: int = _to[i]
		if a < 0 or a >= n or b < 0 or b >= n or a == b or not is_finite(_cost[i]) or _cost[i] <= 0.0 or _cost[i] > 1.0e12:
			status = "invalid"
			return
		_out[a].append(i)
		var d: float = _positions[a].distance_to(_positions[b])
		if not is_finite(d):
			status = "invalid"
			return
		if d > 0.0:
			_scale = minf(_scale, _cost[i] / d)
	if not is_finite(_scale):
		_scale = 0.0
	_g.resize(n)
	_g.fill(INF)
	_parent.resize(n)
	_parent.fill(-1)
	_g[start] = 0.0
	_push(start, 0.0)

func _less(a: Array, b: Array) -> bool:
	return a[0] < b[0] or (a[0] == b[0] and (a[1] < b[1] or (a[1] == b[1] and a[2] < b[2])))

func _push(id: int, g: float) -> void:
	var h: float = 0.0 if _scale == 0.0 or _weight == 0.0 else _scale * _weight * _positions[id].distance_to(_positions[_goal])
	var item: Array = [g + h, h, _serial, id, g]
	_serial += 1
	var i: int = _heap.size()
	_heap.append(item)
	while i > 0:
		var p: int = (i - 1) >> 1
		if not _less(item, _heap[p]):
			break
		_heap[i] = _heap[p]
		i = p
	_heap[i] = item

func _pop() -> Array:
	var first: Array = _heap[0]
	var last: Array = _heap.pop_back()
	if not _heap.is_empty():
		var i: int = 0
		while i * 2 + 1 < _heap.size():
			var j: int = i * 2 + 1
			if j + 1 < _heap.size() and _less(_heap[j + 1], _heap[j]):
				j += 1
			if not _less(_heap[j], last):
				break
			_heap[i] = _heap[j]
			i = j
		_heap[i] = last
	return first

func step(budget: int = 256) -> String:
	for i: int in range(maxi(0, budget)):
		if status != "pending":
			break
		if _heap.is_empty():
			status = "unreachable"
			break
		if _limit >= 0 and expanded >= _limit:
			status = "budget"
			break
		var item := _pop()
		var id: int = item[3]
		if float(item[4]) != _g[id]:
			stale += 1
			continue
		expanded += 1
		if id == _goal:
			status = "found"
			break
		for e: int in _out[id]:
			var next: int = _to[e]
			var g: float = _g[id] + _cost[e]
			if g < _g[next]:
				_g[next] = g
				_parent[next] = e
				_push(next, g)
	return status

func result() -> Dictionary:
	var edges: Array[int] = []
	if status == "found":
		var at: int = _goal
		while at != _start:
			var e: int = _parent[at]
			if e < 0 or edges.size() >= _positions.size():
				return {"status": "invalid", "edges": [], "cost": null, "expanded": expanded, "stale": stale}
			edges.append(e)
			at = _from[e]
		edges.reverse()
	return {"status": status, "edges": edges, "cost": _g[_goal] if status == "found" else null, "expanded": expanded, "stale": stale}
