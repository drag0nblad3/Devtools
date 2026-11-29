extends RefCounted
## Reverse multi-source Dijkstra on a shared directed snapshot.
## Reuse one field for many agents with the same goals. Main-thread sliced API.
const Snapshot = preload("res://runtime/graph_snapshot.gd")
var status: String = "pending"
var expanded: int = 0
var revision: int = -1
var _graph: RefCounted
var _offsets := PackedInt32Array()
var _edges := PackedInt32Array()
var _dist := PackedFloat64Array()
var _next := PackedInt32Array()
var _settled := PackedByteArray()
var _heap: Array[Array] = []

func _init(snapshot: RefCounted, goals: PackedInt32Array) -> void:
	if not snapshot is Snapshot or not snapshot.valid or goals.is_empty():
		status = "invalid"
		return
	_graph = snapshot
	revision = snapshot.revision
	var n: int = snapshot.node_count()
	var m: int = snapshot.edge_count()
	for g: int in goals:
		if g < 0 or g >= n:
			status = "invalid"
			return
	_offsets.resize(n + 1)
	_offsets.fill(0)
	for e: int in m:
		_offsets[snapshot._to[e] + 1] += 1
	for i: int in range(1, n + 1):
		_offsets[i] += _offsets[i - 1]
	var cursor: PackedInt32Array = _offsets.duplicate()
	_edges.resize(m)
	for e: int in m:
		var to: int = snapshot._to[e]
		_edges[cursor[to]] = e
		cursor[to] += 1
	_dist.resize(n)
	_dist.fill(INF)
	_next.resize(n)
	_next.fill(-1)
	_settled.resize(n)
	_settled.fill(0)
	for g: int in goals:
		if _dist[g] != 0.0:
			_dist[g] = 0.0
			_push(g, 0.0)

func _less(a: Array, b: Array) -> bool:
	return a[0] < b[0] or (a[0] == b[0] and a[1] < b[1])

func _push(id: int, cost: float) -> void:
	var item: Array = [cost, id]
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
	for _i: int in range(maxi(0, budget)):
		if status != "pending":
			break
		if _heap.is_empty():
			status = "complete"
			break
		var item := _pop()
		var id: int = item[1]
		if _settled[id] != 0 or float(item[0]) != _dist[id]:
			continue
		_settled[id] = 1
		expanded += 1
		for cursor: int in range(_offsets[id], _offsets[id + 1]):
			var e: int = _edges[cursor]
			var previous: int = _graph._from[e]
			var cost: float = _dist[id] + _graph._cost[e]
			if cost < _dist[previous]:
				_dist[previous] = cost
				_next[previous] = e
				_push(previous, cost)
	if status == "pending" and _heap.is_empty():
		status = "complete"
	return status

func route(start: int) -> Dictionary:
	var result := {"status": "invalid", "edges": [], "cost": null, "revision": revision}
	if status == "invalid" or start < 0 or start >= _dist.size():
		return result
	if _settled[start] == 0:
		result["status"] = "unreachable" if status == "complete" else "pending"
		return result
	var path: Array[int] = []
	var at: int = start
	while _next[at] != -1:
		if path.size() >= _dist.size():
			return result
		var e: int = _next[at]
		path.append(e)
		at = _graph._to[e]
	result["status"] = "found"
	result["edges"] = path
	result["cost"] = _dist[start]
	result["goal"] = at
	return result
