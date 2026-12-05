extends RefCounted
## Visual-only parallel cue timeline. Returns receipts; consumer dispatches
## them to animation, sound, effects and UI. Never commits game rules.
var _events: Array[Dictionary] = []
var _cursor: int = 0
var _time: float = 0.0
var _configured: bool = false

func configure(cues: Array[Dictionary], max_cues: int = 256) -> bool:
	if max_cues < 0 or max_cues > 10000 or cues.size() > max_cues:
		return false
	var next: Array[Dictionary] = []
	var seen: Dictionary = {}
	for c: Dictionary in cues:
		if not c.get("id") is String or str(c["id"]).is_empty() or seen.has(c["id"]) or not c.get("channel") is String or str(c["channel"]).is_empty():
			return false
		if (not c.get("start") is float and not c.get("start") is int) or (not c.get("end") is float and not c.get("end") is int):
			return false
		var start: float = float(c["start"])
		var end: float = float(c["end"])
		if not is_finite(start) or not is_finite(end) or start < 0.0 or end < start or end > 3600.0:
			return false
		seen[c["id"]] = true
		var payload: Variant = c.get("payload")
		if payload is Dictionary or payload is Array:
			payload = payload.duplicate(true)
		next.append({"kind":"start","time":start,"cue":c["id"],"channel":c["channel"],"payload":payload,"required":c.get("required",false)})
		next.append({"kind":"finish","time":end,"cue":c["id"],"channel":c["channel"]})
	next.sort_custom(_earlier)
	_events = next
	_cursor = 0
	_time = 0.0
	_configured = true
	return true

func _earlier(a: Dictionary, b: Dictionary) -> bool:
	if a["time"] != b["time"]:
		return a["time"] < b["time"]
	if a["kind"] != b["kind"]:
		return a["kind"] == "start"
	return str(a["cue"]) < str(b["cue"])

func advance(to: float, max_events: int = 512) -> Dictionary:
	if not _configured or not is_finite(to) or to < _time or max_events < 0 or max_events > 20000:
		return {"status":"invalid","events":[]}
	var end: int = _cursor
	while end < _events.size() and float(_events[end]["time"]) <= to:
		end += 1
		if end-_cursor > max_events:
			return {"status":"budget","events":[]}
	var out: Array[Dictionary] = []
	for i: int in range(_cursor,end):
		out.append(_events[i].duplicate(true))
	_cursor = end
	_time = to
	return {"status":"complete" if _cursor == _events.size() else "pending","events":out}

func clear() -> void:
	_events.clear()
	_cursor = 0
	_time = 0.0
	_configured = false
