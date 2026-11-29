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
	if _running or id.is_empty() or _jobs.has(id) or _jobs.size() >= _capacity or due < _now or interval < 1 or not step.is_valid():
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
