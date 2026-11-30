extends RefCounted
## Explicit effect scopes; no automatic execution of triggers or gameplay rules.
const Manifest = preload("res://runtime/save_manifest.gd")
var _definitions: Dictionary = {}
var _effects: Dictionary = {}
var _capacity: int = 0
var _time: int = 0
var _serial: int = 0

static func _number(value: Variant) -> bool:
	return (value is int or value is float) and is_finite(float(value))

func configure(definitions: Array[Dictionary], capacity: int = 256) -> bool:
	if capacity < 1 or capacity > 10000 or definitions.size() > 10000:
		return false
	var next: Dictionary = {}
	for d: Dictionary in definitions:
		var id: Variant = d.get("id")
		var policy: Variant = d.get("policy")
		var maximum: Variant = d.get("max_stacks",1)
		var priority: Variant = d.get("priority",0)
		var mods: Variant = d.get("modifiers",[])
		var triggers: Variant = d.get("triggers",[])
		if not Manifest._id(id) or next.has(id) or policy not in ["reject","refresh","stack","replace"] or not maximum is int or maximum < 1 or maximum > capacity or not priority is int or not mods is Array or mods.size() > 128 or not triggers is Array or triggers.size() > 128:
			return false
		var checked_mods: Array[Dictionary] = []
		var checked_triggers: Array[Dictionary] = []
		for m: Variant in mods:
			if not m is Dictionary or not Manifest._id(m.get("stat")) or m.get("op") not in ["add","multiply","set","min","max"] or not _number(m.get("value")):
				return false
			checked_mods.append({"stat":m["stat"],"op":m["op"],"value":float(m["value"])})
		for t: Variant in triggers:
			if not t is Dictionary or not Manifest._id(t.get("event")) or not Manifest._id(t.get("action")):
				return false
			checked_triggers.append({"event":t["event"],"action":t["action"]})
		next[id] = {"policy":policy,"max_stacks":maximum if policy == "stack" else 1,"priority":priority,"modifiers":checked_mods,"triggers":checked_triggers}
	_definitions = next
	_effects.clear()
	_capacity = capacity
	_time = 0
	_serial = 0
	return true

func advance(now: int) -> Dictionary:
	if _capacity == 0 or now < _time:
		return {"status":"invalid"}
	_time = now
	var expired: Array[Dictionary] = []
	for token: int in _effects.keys():
		var e: Dictionary = _effects[token]
		if e["expires"] != null and e["expires"] <= now:
			expired.append(e.duplicate())
			_effects.erase(token)
	return {"status":"complete","expired":expired,"time":_time}

func apply(definition: String, duration: int = -1, source: String = "") -> Dictionary:
	if not _definitions.has(definition) or duration == 0 or duration < -1 or (duration > 0 and duration > 9223372036854775807-_time) or (not source.is_empty() and not Manifest._id(source)):
		return {"status":"invalid"}
	var expires: Variant = null if duration == -1 else _time+duration
	var d: Dictionary = _definitions[definition]
	var existing: Array[int] = []
	for token: int in _effects:
		if _effects[token]["definition"] == definition:
			existing.append(token)
	if not existing.is_empty():
		if d["policy"] == "reject":
			return {"status":"duplicate"}
		if d["policy"] == "refresh":
			var e: Dictionary = _effects[existing[0]]
			e["expires"] = expires
			e["source"] = source
			return {"status":"refreshed","effect":e.duplicate()}
		if d["policy"] == "stack" and existing.size() >= d["max_stacks"]:
			return {"status":"stack_limit"}
	var replaced: Array[int] = []
	if d["policy"] == "replace":
		replaced.assign(existing)
	if _effects.size()-replaced.size() >= _capacity:
		return {"status":"capacity"}
	if _serial >= 9223372036854775806:
		return {"status":"invalid"}
	var removed: Array[Dictionary] = []
	for token: int in replaced:
		removed.append(_effects[token].duplicate())
		_effects.erase(token)
	_serial += 1
	var record: Dictionary = {"token":_serial,"definition":definition,"source":source,"applied":_time,"expires":expires}
	_effects[_serial] = record
	return {"status":"applied","effect":record.duplicate(),"removed":removed}

func remove(token: int) -> Dictionary:
	if not _effects.has(token):
		return {}
	var e: Dictionary = _effects[token]
	_effects.erase(token)
	return e.duplicate()

func view() -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for e: Dictionary in _effects.values():
		out.append(e.duplicate())
	return out

static func _before(a: Dictionary,b: Dictionary) -> bool:
	return a["priority"] < b["priority"] or (a["priority"] == b["priority"] and (a["token"] < b["token"] or (a["token"] == b["token"] and a["index"] < b["index"])))

func evaluate(stat: String, base: float) -> Dictionary:
	if not Manifest._id(stat) or not is_finite(base):
		return {"status":"invalid"}
	var terms: Array[Dictionary] = []
	for token: int in _effects:
		var d: Dictionary = _definitions[_effects[token]["definition"]]
		var mods: Array = d["modifiers"]
		for i: int in range(mods.size()):
			if mods[i]["stat"] == stat:
				var term: Dictionary = mods[i].duplicate()
				term.merge({"priority":d["priority"],"token":token,"index":i})
				terms.append(term)
	terms.sort_custom(_before)
	var value: float = base
	for m: Dictionary in terms:
		match m["op"]:
			"add": value += m["value"]
			"multiply": value *= m["value"]
			"set": value = m["value"]
			"min": value = minf(value,m["value"])
			"max": value = maxf(value,m["value"])
		if not is_finite(value):
			return {"status":"overflow"}
	return {"status":"complete","value":value,"terms":terms}

func triggers(event: String) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	if not Manifest._id(event):
		return out
	for token: int in _effects:
		var e: Dictionary = _effects[token]
		var d: Dictionary = _definitions[e["definition"]]
		var entries: Array = d["triggers"]
		for i: int in range(entries.size()):
			if entries[i]["event"] == event:
				out.append({"token":token,"definition":e["definition"],"source":e["source"],"action":entries[i]["action"],"priority":d["priority"],"index":i})
	out.sort_custom(_before)
	return out

func checkpoint() -> Dictionary:
	if _capacity == 0:
		return {}
	return {"version":1,"definitions":_definitions.duplicate(true),"capacity":_capacity,"time":_time,"serial":_serial,"effects":view()}

func restore_checkpoint(saved: Dictionary) -> bool:
	if _capacity == 0 or saved.get("version") != 1 or saved.get("definitions") != _definitions or saved.get("capacity") != _capacity or not saved.get("time") is int or saved["time"] < 0 or not saved.get("serial") is int or saved["serial"] < 0 or not saved.get("effects") is Array or saved["effects"].size() > _capacity:
		return false
	var next: Dictionary = {}
	var counts: Dictionary = {}
	var previous: int = 0
	for e: Variant in saved["effects"]:
		if not e is Dictionary or not _definitions.has(e.get("definition")) or not e.get("token") is int or e["token"] <= previous or e["token"] > saved["serial"] or not e.get("applied") is int or e["applied"] < 0 or e["applied"] > saved["time"] or not e.has("expires") or (e["expires"] != null and (not e["expires"] is int or e["expires"] <= saved["time"])) or not e.get("source") is String or (not e["source"].is_empty() and not Manifest._id(e["source"])):
			return false
		var definition: String = e["definition"]
		counts[definition] = int(counts.get(definition,0))+1
		if counts[definition] > _definitions[definition]["max_stacks"]:
			return false
		previous = e["token"]
		next[previous] = {"token":previous,"definition":definition,"source":e["source"],"applied":e["applied"],"expires":e["expires"]}
	_effects = next
	_time = saved["time"]
	_serial = saved["serial"]
	return true
