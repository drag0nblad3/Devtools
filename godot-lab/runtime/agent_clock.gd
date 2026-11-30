extends RefCounted
## Indexed due-time heap, deterministic FIFO ties, bounded callbacks per run.
var _heap: Array[Dictionary] = []
var _jobs: Dictionary = {}
var _now: int = 0
var _serial: int = 0
var _capacity: int = 10000
var _running: bool = false

func _init(capacity: int = 10000) -> void:
	_capacity = clampi(capacity, 1, 100000)

func _before(a: Dictionary, b: Dictionary) -> bool:
	return a["due"] < b["due"] or (a["due"] == b["due"] and a["order"] < b["order"])

func _swap(i: int, j: int) -> void:
	var a: Dictionary = _heap[i]
	_heap[i] = _heap[j]
	_heap[j] = a
	_heap[i]["index"] = i
	_heap[j]["index"] = j

func _up(index: int) -> void:
	var i: int = index
	while i > 0:
		var p: int = (i-1) >> 1
		if not _before(_heap[i],_heap[p]):
			break
		_swap(i,p)
		i = p

func _down(index: int) -> void:
	var i: int = index
	while i*2+1 < _heap.size():
		var c: int = i*2+1
		if c+1 < _heap.size() and _before(_heap[c+1],_heap[c]):
			c += 1
		if not _before(_heap[c],_heap[i]):
			break
		_swap(i,c)
		i = c

func _push(e: Dictionary) -> void:
	e["index"] = _heap.size()
	_heap.append(e)
	_up(e["index"])

func _remove(e: Dictionary) -> void:
	var i: int = e["index"]
	var last: Dictionary = _heap.pop_back()
	if i < _heap.size():
		_heap[i] = last
		last["index"] = i
		_up(i)
		_down(last["index"])
	e["index"] = -1

func add(id: String, due: int, interval: int, step: Callable) -> bool:
	if _running or id.is_empty() or _jobs.has(id) or _jobs.size() >= _capacity or due < _now or interval < 1 or _serial >= 9223372036854775806 or not step.is_valid():
		return false
	_serial += 1
	var e: Dictionary = {"id":id,"due":due,"interval":interval,"step":step,"order":_serial,"index":-1}
	_jobs[id] = e
	_push(e)
	return true

func cancel(id: String) -> bool:
	if _running or not _jobs.has(id):
		return false
	var e: Dictionary = _jobs[id]
	_jobs.erase(id)
	_remove(e)
	return true

func wake(id: String, due: int) -> bool:
	if _running or not _jobs.has(id) or due < _now:
		return false
	var e: Dictionary = _jobs[id]
	if due >= e["due"]:
		return false
	e["due"] = due
	_up(e["index"])
	return true

func run(now: int, budget: int = 100) -> Dictionary:
	if _running or now < _now or budget < 1:
		return {"status":"invalid"}
	_running = true
	_now = now
	var records: Array[Dictionary] = []
	while records.size() < budget and not _heap.is_empty() and _heap[0]["due"] <= now:
		var e: Dictionary = _heap[0]
		_remove(e)
		var due: int = e["due"]
		var id: String = e["id"]
		var callback: Callable = e["step"]
		var r: Variant = callback.call({"id":id,"now":now,"due":due,"late_by":now-due}) if callback.is_valid() else null
		var valid: bool = r is Dictionary
		var delay: int = e["interval"]
		var done: bool = false
		if valid:
			var raw_delay: Variant = r.get("delay",delay)
			var raw_done: Variant = r.get("done",false)
			valid = raw_delay is int and raw_delay > 0 and raw_delay <= 9223372036854775807-now and raw_done is bool
			if valid:
				delay = raw_delay
				done = raw_done
		if valid and not done and _serial >= 9223372036854775806:
			valid = false
		if not valid or done:
			_jobs.erase(id)
		else:
			_serial += 1
			e["due"] = now+delay
			e["order"] = _serial
			_push(e)
		records.append({"id":id,"due":due,"late_by":now-due,"status":("failed" if not valid else ("done" if done else "ran"))})
	_running = false
	return {"status":"complete","records":records,"pending":_jobs.size(),"due_remaining":not _heap.is_empty() and _heap[0]["due"] <= now,"next_due":null if _heap.is_empty() else _heap[0]["due"]}

## Data only; caller resolves stable IDs to trusted callbacks on restore.
func checkpoint() -> Dictionary:
	if _running:
		return {}
	var entries: Array[Dictionary] = []
	for e: Dictionary in _jobs.values():
		entries.append({"id":e["id"],"due":e["due"],"interval":e["interval"],"order":e["order"]})
	entries.sort_custom(func(a: Dictionary,b: Dictionary) -> bool: return a["order"] < b["order"])
	return {"version":1,"capacity":_capacity,"now":_now,"serial":_serial,"entries":entries}

func restore_checkpoint(data: Dictionary, resolve: Callable) -> bool:
	if _running or not resolve.is_valid():
		return false
	var capacity: Variant = data.get("capacity")
	var tick: Variant = data.get("now")
	var serial: Variant = data.get("serial")
	var entries: Variant = data.get("entries")
	if data.get("version") != 1 or not capacity is int or capacity < 1 or capacity > 100000 or not tick is int or tick < 0 or not serial is int or serial < 0 or serial > 9223372036854775806 or not entries is Array or entries.size() > capacity:
		return false
	var candidate: Array[Dictionary] = []
	var ids: Dictionary = {}
	var orders: Dictionary = {}
	for e: Variant in entries:
		if not e is Dictionary:
			return false
		var id: Variant = e.get("id")
		var due: Variant = e.get("due")
		var interval: Variant = e.get("interval")
		var order: Variant = e.get("order")
		if not id is String or id.is_empty() or ids.has(id) or not due is int or due < 0 or not interval is int or interval < 1 or not order is int or order < 1 or order > serial or orders.has(order):
			return false
		ids[id] = true
		orders[order] = true
		candidate.append({"id":id,"due":due,"interval":interval,"order":order,"index":-1})
	# Resolve only after validating all data. Block scheduler mutations during resolver calls.
	_running = true
	for e: Dictionary in candidate:
		var callback: Variant = resolve.call(e["id"])
		if not callback is Callable or not callback.is_valid():
			_running = false
			return false
		e["step"] = callback
	_running = false
	_heap.clear()
	_jobs.clear()
	_capacity = capacity
	_now = tick
	_serial = serial
	for e: Dictionary in candidate:
		_jobs[e["id"]] = e
		_push(e)
	return true
