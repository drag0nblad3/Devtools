extends RefCounted
## Optional guidance based on committed observed events; no rules authority.
var _definitions: Array[Dictionary] = []
var _progress := PackedInt32Array()
var _index: int = 0
var _dismissed: bool = false
var _last: int = 0

static func _id(v: Variant) -> bool:
	return v is String and not v.is_empty() and v.length() <= 160

static func _scalar(v: Variant) -> bool:
	return v == null or v is String or v is bool or v is int or (v is float and is_finite(v))

func configure(definitions: Array[Dictionary]) -> bool:
	if definitions.is_empty() or definitions.size() > 256:
		return false
	var next: Array[Dictionary] = []
	var seen: Dictionary = {}
	for d: Dictionary in definitions:
		var key: Variant = d.get("id")
		var event: Variant = d.get("event")
		var n: Variant = d.get("count",1)
		var optional: Variant = d.get("optional",false)
		var predicates: Variant = d.get("match",{})
		if not _id(key) or seen.has(key) or not _id(event) or not n is int or n < 1 or n > 100000 or not optional is bool or not predicates is Dictionary or predicates.size() > 32:
			return false
		for field: Variant in predicates:
			if not _id(field) or not _scalar(predicates[field]):
				return false
		seen[key] = true
		next.append({"id":key,"event":event,"count":n,"optional":optional,"match":predicates.duplicate()})
	_definitions = next
	_progress.resize(next.size())
	_progress.fill(0)
	_index = 0
	_dismissed = false
	_last = 0
	return true

func view() -> Dictionary:
	return {"status":"dismissed" if _dismissed else ("complete" if _index == _definitions.size() else "active"),"current":_definitions[_index]["id"] if _index < _definitions.size() else null,"progress":_progress.duplicate(),"last_sequence":_last}

func observe(sequence: int,event: String,payload: Dictionary = {}) -> Dictionary:
	if sequence < 1 or not _id(event):
		return {"status":"invalid"}
	if sequence <= _last:
		return {"status":"duplicate","last_sequence":_last}
	_last = sequence
	if _dismissed or _index == _definitions.size():
		return view()
	var d: Dictionary = _definitions[_index]
	if event != d["event"]:
		return view()
	for field: String in d["match"]:
		if not payload.has(field) or payload[field] != d["match"][field]:
			return view()
	_progress[_index] += 1
	if _progress[_index] < d["count"]:
		return view()
	_index += 1
	var result: Dictionary = view()
	result["completed"] = d["id"]
	return result

func skip() -> Dictionary:
	if _dismissed or _index == _definitions.size() or not _definitions[_index]["optional"]:
		return {"status":"unavailable"}
	var key: String = _definitions[_index]["id"]
	_index += 1
	var result: Dictionary = view()
	result["skipped"] = key
	return result

func dismiss() -> Dictionary:
	_dismissed = true
	return view()

func restart() -> Dictionary:
	_index = 0
	_progress.fill(0)
	_dismissed = false
	return view()

func checkpoint() -> Dictionary:
	return {"version":1,"definitions":_definitions.duplicate(true),"index":_index,"progress":_progress.duplicate(),"dismissed":_dismissed,"last":_last}

func restore_checkpoint(saved: Dictionary) -> bool:
	if saved.get("version") != 1 or saved.get("definitions") != _definitions or not saved.get("index") is int or saved["index"] < 0 or saved["index"] > _definitions.size() or not saved.get("dismissed") is bool or not saved.get("last") is int or saved["last"] < 0 or not saved.get("progress") is PackedInt32Array or saved["progress"].size() != _definitions.size():
		return false
	var progress: PackedInt32Array = saved["progress"]
	var index: int = saved["index"]
	for i: int in range(progress.size()):
		var n: int = progress[i]
		var d: Dictionary = _definitions[i]
		if n < 0 or n > d["count"] or (i < index and not d["optional"] and n != d["count"]) or (i == index and n >= d["count"]) or (i > index and n != 0):
			return false
	_index = index
	_progress = progress.duplicate()
	_dismissed = saved["dismissed"]
	_last = saved["last"]
	return true
