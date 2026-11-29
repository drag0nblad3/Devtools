extends RefCounted
## One persistent worker; bounded pending and completed queues. Main-thread API.
## Only plain data crosses thread boundaries. No scene tree or resource mutation.
const Route = preload("res://runtime/grid_route.gd")
const GraphRoute = preload("res://runtime/graph_route.gd")
const Snapshot = preload("res://runtime/graph_snapshot.gd")
var _thread: Thread
var _mutex := Mutex.new()
var _wake := Semaphore.new()
var _stopping := false
var _revision: int = 0
var _next_id: int = 1
var _capacity: int = 8
var _pending: Array[Dictionary] = []
var _completed: Array[Dictionary] = []
var _active: bool = false

func start_worker(capacity: int = 8) -> bool:
	if _thread != null or capacity < 1 or capacity > 128:
		return false
	_capacity = capacity
	_stopping = false
	_thread = Thread.new()
	if _thread.start(_run) != OK:
		_thread = null
		return false
	return true

func set_revision(value: int) -> bool:
	_mutex.lock()
	if value < _revision:
		_mutex.unlock()
		return false
	if value != _revision:
		_revision = value
		_pending.clear()
		_completed.clear()
	_mutex.unlock()
	return true

func submit(w: int, h: int, costs: PackedFloat64Array, start: int, goal: int, revision: int, diagonal: bool = true, weight: float = 1.0, limit: int = -1) -> int:
	if _thread == null or w < 1 or h < 1 or w > 2000000 or h > 2000000 or w * h > 2000000 or costs.size() != w * h:
		return -1
	_mutex.lock()
	if _stopping or revision != _revision or _pending.size() + _completed.size() + int(_active) >= _capacity:
		_mutex.unlock()
		return -1
	var id: int = _next_id
	_next_id += 1
	_pending.append({"kind": "grid", "id": id, "revision": revision, "w": w, "h": h, "costs": costs.duplicate(), "start": start, "goal": goal, "diagonal": diagonal, "weight": weight, "limit": limit})
	_mutex.unlock()
	_wake.post()
	return id

func submit_graph(positions: PackedVector3Array, sources: PackedInt32Array, destinations: PackedInt32Array, costs: PackedFloat64Array, start: int, goal: int, revision: int, weight: float = 1.0, limit: int = -1) -> int:
	if _thread == null or positions.is_empty() or positions.size() > 200000 or sources.size() > 2000000 or sources.size() != destinations.size() or destinations.size() != costs.size():
		return -1
	_mutex.lock()
	if _stopping or revision != _revision or _pending.size() + _completed.size() + int(_active) >= _capacity:
		_mutex.unlock()
		return -1
	var id: int = _next_id
	_next_id += 1
	_pending.append({"kind": "graph", "id": id, "revision": revision, "positions": positions.duplicate(), "sources": sources.duplicate(), "destinations": destinations.duplicate(), "costs": costs.duplicate(), "start": start, "goal": goal, "weight": weight, "limit": limit})
	_mutex.unlock()
	_wake.post()
	return id

func submit_snapshot(snapshot: RefCounted, start: int, goal: int, revision: int, weight: float = 1.0, limit: int = -1) -> int:
	if _thread == null or not snapshot is Snapshot or not snapshot.valid or snapshot.revision != revision:
		return -1
	_mutex.lock()
	if _stopping or revision != _revision or _pending.size() + _completed.size() + int(_active) >= _capacity:
		_mutex.unlock()
		return -1
	var id: int = _next_id
	_next_id += 1
	_pending.append({"kind": "snapshot", "id": id, "revision": revision, "snapshot": snapshot, "start": start, "goal": goal, "weight": weight, "limit": limit})
	_mutex.unlock()
	_wake.post()
	return id

func drain() -> Array[Dictionary]:
	_mutex.lock()
	var out: Array[Dictionary] = _completed.duplicate()
	_completed.clear()
	_mutex.unlock()
	return out

func _obsolete(revision: int) -> bool:
	_mutex.lock()
	var obsolete: bool = _stopping or revision != _revision
	_mutex.unlock()
	return obsolete

func _run() -> void:
	while true:
		_wake.wait()
		_mutex.lock()
		if _stopping:
			_mutex.unlock()
			return
		if _pending.is_empty():
			_mutex.unlock()
			continue
		var job: Dictionary = _pending.pop_front()
		_active = true
		_mutex.unlock()
		var q: RefCounted
		if job["kind"] == "snapshot":
			q = GraphRoute.new(PackedVector3Array(), PackedInt32Array(), PackedInt32Array(), PackedFloat64Array(), job["start"], job["goal"], job["weight"], job["limit"], job["snapshot"])
		elif job["kind"] == "graph":
			q = GraphRoute.new(job["positions"], job["sources"], job["destinations"], job["costs"], job["start"], job["goal"], job["weight"], job["limit"])
		else:
			q = Route.new(job["w"], job["h"], job["costs"], job["start"], job["goal"], job["diagonal"], job["weight"], job["limit"])
		while q.status == "pending" and not _obsolete(job["revision"]):
			q.step(256)
		var result: Dictionary = q.result()
		_mutex.lock()
		_active = false
		if not _stopping and job["revision"] == _revision:
			_completed.append({"id": job["id"], "revision": job["revision"], "kind": job["kind"], "result": result})
		_mutex.unlock()

func shutdown() -> void:
	if _thread == null:
		return
	_mutex.lock()
	_stopping = true
	_pending.clear()
	_completed.clear()
	_mutex.unlock()
	_wake.post()
	_thread.wait_to_finish()
	_thread = null
	# Discard surplus semaphore posts from invalidated queued work.
	_wake = Semaphore.new()
