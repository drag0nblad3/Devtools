extends RefCounted
## Weighted A* on a fixed snapshot. Zero cost means blocked.
## Work budget counts heap pops, including stale entries. No engine objects used.
var width: int
var height: int
var costs: PackedFloat64Array
var diagonal: bool
var minimum: float = INF
var status: String = "pending"
var expanded: int = 0
var stale: int = 0
var _goal: int
var _g: PackedFloat64Array
var _parent: PackedInt32Array
var _heap: Array = []
var _serial: int = 0
var _weight: float
var _limit: int

func _init(w: int, h: int, values: PackedFloat64Array, start: int, goal: int, allow_diagonal: bool = true, weight: float = 1.0, limit: int = -1) -> void:
	width = w
	height = h
	diagonal = allow_diagonal
	_goal = goal
	_weight = weight
	_limit = limit
	if w < 1 or h < 1 or w * h > 2000000 or values.size() != w * h or not is_finite(weight) or weight < 0.0 or weight > 5.0 or limit < -1:
		status = "invalid"
		return
	costs = values.duplicate()
	for c: float in costs:
		if not is_finite(c) or c < 0.0 or c > 1.0e12:
			status = "invalid"
			return
		if c > 0.0:
			minimum = minf(minimum, c)
	if not _pass(start) or not _pass(goal):
		status = "unreachable"
		return
	_g.resize(costs.size())
	_g.fill(INF)
	_parent.resize(costs.size())
	_parent.fill(-1)
	_g[start] = 0.0
	_push(start, 0.0)

func _pass(id: int) -> bool:
	return id >= 0 and id < costs.size() and costs[id] > 0.0

func _heuristic(id: int) -> float:
	@warning_ignore("integer_division")
	var dy: int = absi(id / width - _goal / width)
	var dx: int = absi(id % width - _goal % width)
	return minimum * _weight * (maxi(dx, dy) + (sqrt(2.0) - 1.0) * mini(dx, dy) if diagonal else dx + dy)

func _less(a: Array, b: Array) -> bool:
	return a[0] < b[0] or (a[0] == b[0] and (a[1] < b[1] or (a[1] == b[1] and a[2] < b[2])))

func _push(id: int, g: float) -> void:
	var h := _heuristic(id)
	var v: Array = [g + h, h, _serial, id, g]
	_serial += 1
	var i: int = _heap.size()
	_heap.append(v)
	while i > 0:
		var p: int = (i - 1) >> 1
		if not _less(v, _heap[p]):
			break
		_heap[i] = _heap[p]
		i = p
	_heap[i] = v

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

func _relax(id: int, next: int, length: float) -> void:
	var g: float = _g[id] + length * costs[next]
	if g < _g[next]:
		_g[next] = g
		_parent[next] = id
		_push(next, g)

func _expand(id: int) -> void:
	var x: int = id % width
	@warning_ignore("integer_division")
	var y: int = id / width
	var l: bool = x > 0 and _pass(id - 1)
	var r: bool = x < width - 1 and _pass(id + 1)
	var u: bool = y > 0 and _pass(id - width)
	var d: bool = y < height - 1 and _pass(id + width)
	if l: _relax(id, id - 1, 1.0)
	if r: _relax(id, id + 1, 1.0)
	if u: _relax(id, id - width, 1.0)
	if d: _relax(id, id + width, 1.0)
	if not diagonal: return
	var length := sqrt(2.0)
	if l and u and _pass(id - width - 1): _relax(id, id - width - 1, length)
	if r and u and _pass(id - width + 1): _relax(id, id - width + 1, length)
	if l and d and _pass(id + width - 1): _relax(id, id + width - 1, length)
	if r and d and _pass(id + width + 1): _relax(id, id + width + 1, length)

func step(budget: int = 256) -> String:
	for i: int in range(maxi(0, budget)):
		if status != "pending": break
		if _limit >= 0 and expanded >= _limit:
			status = "budget"
			break
		if _heap.is_empty():
			status = "unreachable"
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
		_expand(id)
	return status

func result() -> Dictionary:
	var path: Array[int] = []
	if status == "found":
		var id: int = _goal
		while id >= 0:
			path.append(id)
			id = _parent[id]
		path.reverse()
	return {"status": status, "path": path, "cost": _g[_goal] if status == "found" else null, "expanded": expanded, "stale": stale}
