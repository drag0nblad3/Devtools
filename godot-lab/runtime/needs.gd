extends RefCounted
## Individual continuous meters. Explicit endpoint effects and hysteretic urgency.
var _meters: Dictionary = {}
var _time: float = 0.0

func _number(v: Variant) -> bool:
	return (v is int or v is float) and is_finite(float(v))

func configure(definitions: Array[Dictionary]) -> bool:
	if definitions.is_empty() or definitions.size() > 256:
		return false
	var next: Dictionary = {}
	for d: Dictionary in definitions:
		var id: Variant = d.get("id")
		var minimum: Variant = d.get("min",0.0)
		var maximum: Variant = d.get("max",1.0)
		var value: Variant = d.get("value",maximum)
		var rate: Variant = d.get("rate",0.0)
		var low: Variant = d.get("low",minimum)
		var high: Variant = d.get("high",maximum)
		if not id is String or id.is_empty() or id.length() > 120 or next.has(id) or not _number(minimum) or not _number(maximum) or not _number(value) or not _number(rate) or not _number(low) or not _number(high) or minimum >= maximum or value < minimum or value > maximum or low < minimum or high > maximum or low >= high or not is_finite(float(maximum)-float(minimum)):
			return false
		next[id] = {"id":id,"min":float(minimum),"max":float(maximum),"value":float(value),"rate":float(rate),"low":float(low),"high":float(high),"urgent":value <= low}
	_meters = next
	_time = 0.0
	return true

func advance(now: float, effects: Array[Dictionary] = []) -> Dictionary:
	if _meters.is_empty() or not is_finite(now) or now < _time or effects.size() > 10000:
		return {"status":"invalid"}
	var sums: Dictionary = {}
	for e: Dictionary in effects:
		var id: Variant = e.get("id")
		var delta: Variant = e.get("delta")
		if not _meters.has(id) or not _number(delta):
			return {"status":"invalid"}
		var sum: float = float(sums.get(id,0.0))+float(delta)
		if not is_finite(sum):
			return {"status":"overflow"}
		sums[id] = sum
	var next: Dictionary = {}
	var events: Array[Dictionary] = []
	for id: String in _meters:
		var m: Dictionary = _meters[id]
		var raw: float = float(m["value"])+float(m["rate"])*(now-_time)
		if not is_finite(raw):
			return {"status":"overflow"}
		var endpoint: float = clampf(raw,m["min"],m["max"])+float(sums.get(id,0.0))
		if not is_finite(endpoint):
			return {"status":"overflow"}
		var value: float = clampf(endpoint,m["min"],m["max"])
		var urgent: bool = value < m["high"] if m["urgent"] else value <= m["low"]
		if urgent != m["urgent"]:
			events.append({"id":id,"urgent":urgent,"time":now})
		next[id] = {"value":value,"urgent":urgent}
	for id: String in next:
		_meters[id]["value"] = next[id]["value"]
		_meters[id]["urgent"] = next[id]["urgent"]
	_time = now
	return {"status":"complete","events":events}

func view() -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for m: Dictionary in _meters.values():
		var row: Dictionary = m.duplicate()
		row["deficit"] = 1.0-(float(m["value"])-float(m["min"]))/(float(m["max"])-float(m["min"]))
		out.append(row)
	return out

func checkpoint() -> Dictionary:
	if _meters.is_empty():
		return {}
	var rows: Array[Dictionary] = []
	for m: Dictionary in _meters.values():
		rows.append(m.duplicate())
	return {"version":1,"time":_time,"meters":rows}

func restore_checkpoint(data: Dictionary) -> bool:
	if data.get("version") != 1 or not _number(data.get("time")) or data["time"] < 0.0 or not data.get("meters") is Array:
		return false
	var rows: Array[Dictionary] = []
	for m: Variant in data["meters"]:
		if not m is Dictionary or not m.get("urgent") is bool:
			return false
		for k: String in ["min","max","value","rate","low","high"]:
			if not _number(m.get(k)):
				return false
		if (m["value"] <= m["low"] and not m["urgent"]) or (m["value"] >= m["high"] and m["urgent"]):
			return false
		rows.append(m)
	if not configure(rows):
		return false
	for m: Dictionary in rows:
		_meters[m["id"]]["urgent"] = m["urgent"]
	_time = float(data["time"])
	return true
