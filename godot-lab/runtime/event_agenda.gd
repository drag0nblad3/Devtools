extends RefCounted
## Indexed due-time heap for data-only events. Main-thread API.
var _heap: Array[Dictionary] = []
var _indices: Dictionary = {}
var _now: int = 0
var _serial: int = 0
var _capacity: int

func _init(capacity: int = 10000) -> void:
	_capacity = clampi(capacity,1,100000)

func _before(a: Dictionary, b: Dictionary) -> bool:
	return a["due"] < b["due"] or (a["due"] == b["due"] and (a["priority"] > b["priority"] or (a["priority"] == b["priority"] and a["id"] < b["id"])))

func _swap(i: int, j: int) -> void:
	var a: Dictionary = _heap[i]
	_heap[i] = _heap[j]
	_heap[j] = a
	_indices[_heap[i]["id"]] = i
	_indices[_heap[j]["id"]] = j

func _up(index: int) -> void:
	var i: int = index
	while i > 0:
		var p: int = (i-1)>>1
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

func _push(event: Dictionary) -> void:
	var i: int = _heap.size()
	_heap.append(event)
	_indices[event["id"]] = i
	_up(i)

func _remove(i: int) -> Dictionary:
	var event: Dictionary = _heap[i]
	var last: Dictionary = _heap.pop_back()
	_indices.erase(event["id"])
	if i < _heap.size():
		_heap[i] = last
		_indices[last["id"]] = i
		_up(i)
		_down(_indices[last["id"]])
	return event

func count() -> int:
	return _heap.size()

func now() -> int:
	return _now

func next_due() -> int:
	return -1 if _heap.is_empty() else int(_heap[0]["due"])

## Payload is a finite flat primitive dictionary. No object references or closures.
func _valid_payload(payload: Dictionary) -> bool:
	if payload.size() > 128:
		return false
	for key: Variant in payload:
		if not key is String or key.is_empty() or key.length() > 160:
			return false
		var value: Variant = payload[key]
		if value != null and not (value is bool or value is int or value is float or value is String):
			return false
		if (value is float and not is_finite(value)) or (value is String and value.length() > 4096):
			return false
	return true

func add(kind: String, due: int, payload: Dictionary = {}, priority: int = 0) -> int:
	if kind.is_empty() or kind.length() > 160 or due < _now or _heap.size() >= _capacity or _serial >= 9223372036854775806 or not _valid_payload(payload):
		return -1
	_serial += 1
	_push({"id":_serial,"kind":kind,"due":due,"priority":priority,"payload":payload.duplicate()})
	return _serial

func cancel(id: int) -> bool:
	if not _indices.has(id):
		return false
	_remove(_indices[id])
	return true

func reschedule(id: int, due: int) -> bool:
	if not _indices.has(id) or due < _now:
		return false
	var e: Dictionary = _remove(_indices[id])
	e["due"] = due
	_push(e)
	return true

func drain(tick: int, budget: int = 100) -> Dictionary:
	if tick < _now or budget < 1 or budget > 100000:
		return {"status":"invalid"}
	_now = tick
	var events: Array[Dictionary] = []
	while events.size() < budget and not _heap.is_empty() and _heap[0]["due"] <= tick:
		events.append(_remove(0))
	return {"status":"pending" if next_due() >= 0 and next_due() <= tick else "complete","events":events,"next_due":next_due(),"remaining":_heap.size()}

## Detached Variant snapshot; includes overdue events after a partial drain.
func checkpoint() -> Dictionary:
	var events: Array[Dictionary] = _heap.duplicate(true)
	events.sort_custom(func(a: Dictionary,b: Dictionary) -> bool: return a["id"] < b["id"])
	return {"version":1,"capacity":_capacity,"now":_now,"serial":_serial,"events":events}

func restore_checkpoint(data: Dictionary) -> bool:
	var capacity: Variant = data.get("capacity")
	var tick: Variant = data.get("now")
	var serial: Variant = data.get("serial")
	var events: Variant = data.get("events")
	if data.get("version") != 1 or not capacity is int or capacity < 1 or capacity > 100000 or not tick is int or tick < 0 or not serial is int or serial < 0 or serial > 9223372036854775806 or not events is Array or events.size() > capacity:
		return false
	var candidate: Array[Dictionary] = []
	var seen: Dictionary = {}
	for e: Variant in events:
		if not e is Dictionary:
			return false
		var id: Variant = e.get("id")
		var kind: Variant = e.get("kind")
		var due: Variant = e.get("due")
		var priority: Variant = e.get("priority")
		var payload: Variant = e.get("payload")
		if not id is int or id < 1 or id > serial or seen.has(id) or not kind is String or kind.is_empty() or kind.length() > 160 or not due is int or due < 0 or not priority is int or not payload is Dictionary or not _valid_payload(payload):
			return false
		seen[id] = true
		candidate.append({"id":id,"kind":kind,"due":due,"priority":priority,"payload":payload.duplicate()})
	# All validation before replacement; heap shape is reconstructed from ordered keys.
	_heap.clear()
	_indices.clear()
	_capacity = capacity
	_now = tick
	_serial = serial
	for e: Dictionary in candidate:
		_push(e)
	return true
