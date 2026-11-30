extends RefCounted
## Visual receipts only, no callbacks or rule authority.
var _items: Array[Dictionary] = []
var _cursor: int = 0
var _elapsed: float = 0.0
var _speed: float = 1.0
var _capacity: int
var _serial: int = 0
var _started: bool = false

func _init(capacity: int = 256) -> void:
	_capacity = clampi(capacity,1,10000)

func count() -> int:
	return _items.size()-_cursor

func set_speed(speed: float) -> bool:
	if not is_finite(speed) or speed < 0.0 or speed > 16.0:
		return false
	_speed = speed
	return true

func enqueue(entries: Array[Dictionary]) -> PackedInt64Array:
	var ids := PackedInt64Array()
	if entries.is_empty() or entries.size() > _capacity-count() or _serial > 9223372036854775806-entries.size():
		return ids
	var next: Array[Dictionary] = []
	for e: Dictionary in entries:
		var kind: Variant = e.get("kind")
		var duration: Variant = e.get("duration")
		if not kind is String or kind.is_empty() or kind.length() > 160 or not (duration is int or duration is float) or not is_finite(float(duration)) or duration < 0 or duration > 3600:
			return ids
		# Caller supplies trusted data-only presentation payloads.
		next.append({"kind":kind,"duration":float(duration),"payload":bytes_to_var(var_to_bytes(e.get("payload")))})
	if _cursor > 0:
		_items = _items.slice(_cursor)
		_cursor = 0
	for e: Dictionary in next:
		_serial += 1
		e["id"] = _serial
		_items.append(e)
		ids.append(_serial)
	return ids

func _finish(events: Array[Dictionary], skipped: bool) -> void:
	var e: Dictionary = _items[_cursor]
	events.append({"kind":"finish","id":e["id"],"event":e["kind"],"skipped":skipped})
	_cursor += 1
	_elapsed = 0.0
	_started = false

func advance(dt: float, budget: int = 32, skip: bool = false) -> Dictionary:
	var events: Array[Dictionary] = []
	if not is_finite(dt) or dt < 0.0 or dt > 3600.0 or budget < 1 or budget > 10000:
		return {"status":"invalid","events":events,"unused":0.0}
	var remaining: float = dt*_speed
	var used: int = 0
	while count() > 0 and used < budget:
		var e: Dictionary = _items[_cursor]
		if not _started:
			events.append({"kind":"start","id":e["id"],"event":e["kind"],"payload":bytes_to_var(var_to_bytes(e["payload"])),"skipped":skip})
			_started = true
		if skip:
			_finish(events,true)
			used += 1
			continue
		var need: float = e["duration"]-_elapsed
		var taken: float = minf(need,remaining)
		_elapsed += taken
		remaining -= taken
		if _elapsed >= e["duration"]:
			_finish(events,false)
			used += 1
			continue
		break
	var active: Variant = null
	if count() > 0 and _started:
		active = {"id":_items[_cursor]["id"],"progress":_elapsed/_items[_cursor]["duration"]}
	return {"status":"pending" if count() > 0 else "complete","events":events,"completed":used,"unused":remaining,"active":active}

func cancel() -> PackedInt64Array:
	var ids := PackedInt64Array()
	for i: int in range(_cursor,_items.size()):
		ids.append(_items[i]["id"])
	_items.clear()
	_cursor = 0
	_elapsed = 0.0
	_started = false
	return ids
