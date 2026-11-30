extends RefCounted
## Private bounded contextual reward memory. No implicit action execution or shared knowledge.
var _rng := RandomNumberGenerator.new()
var _entries: Dictionary = {}
var _pending: Dictionary = {}
var _serial: int = 0
var _capacity: int = 0
var _alpha: float = 0.2
var _exploration: float = 0.1
var _prior: float = 0.5
var _id: String = ""

func _label(x: Variant) -> bool:
	return x is String and not x.is_empty() and x.length() <= 160

func _unit(x: Variant) -> bool:
	return (x is float or x is int) and is_finite(float(x)) and x >= 0.0 and x <= 1.0

func configure(id: String, seed_value: int = 1, capacity: int = 256, alpha: float = 0.2, exploration: float = 0.1, prior: float = 0.5) -> bool:
	if _capacity != 0 or not _label(id) or capacity < 1 or capacity > 100000 or not _unit(alpha) or alpha == 0.0 or not _unit(exploration) or not _unit(prior):
		return false
	_id = id
	_capacity = capacity
	_alpha = alpha
	_exploration = exploration
	_prior = prior
	_rng.seed = seed_value ^ hash(id)
	return true

func _key(context: String, action: String) -> String:
	return JSON.stringify([context,action])

func choose(context: String, actions: Array[Dictionary]) -> Dictionary:
	if _capacity == 0 or not _label(context) or actions.size() > 1024:
		return {"status":"invalid"}
	if not _pending.is_empty():
		return {"status":"awaiting_reward","token":_pending["token"]}
	var seen: Dictionary = {}
	var ranked: Array[Dictionary] = []
	for a: Dictionary in actions:
		var id: Variant = a.get("id")
		if not _label(id) or seen.has(id) or not a.get("legal") is bool:
			return {"status":"invalid"}
		seen[id] = true
		if not a["legal"]:
			continue
		var e: Dictionary = _entries.get(_key(context,id),{})
		ranked.append({"id":id,"value":e.get("value",_prior),"count":e.get("count",0)})
	if ranked.is_empty():
		return {"status":"no_legal_action","ranked":ranked}
	if _serial >= 9223372036854775806:
		return {"status":"token_exhausted"}
	ranked.sort_custom(func(a: Dictionary,b: Dictionary) -> bool: return a["value"] > b["value"] or (a["value"] == b["value"] and a["id"] < b["id"]))
	var explore: bool = _exploration > 0.0 and _rng.randf() < _exploration
	var selected: Dictionary = ranked[_rng.randi_range(0,ranked.size()-1)] if explore else ranked[0]
	_serial += 1
	_pending = {"token":_serial,"context":context,"action":selected["id"]}
	return {"status":"selected","token":_serial,"action":selected["id"],"explored":explore,"ranked":ranked}

func reward(token: int, value: float) -> bool:
	if _pending.is_empty() or _pending["token"] != token or not _unit(value):
		return false
	var context: String = _pending["context"]
	var action: String = _pending["action"]
	var k: String = _key(context,action)
	var old: Dictionary = _entries.get(k,{})
	var estimate: float = old.get("value",_prior)
	var count: int = old.get("count",0)
	if count >= 9223372036854775806:
		return false
	_entries.erase(k)
	_entries[k] = {"context":context,"action":action,"value":estimate+_alpha*(value-estimate),"count":count+1}
	if _entries.size() > _capacity:
		_entries.erase(_entries.keys()[0])
	_pending.clear()
	return true

func cancel(token: int) -> bool:
	if _pending.is_empty() or _pending["token"] != token:
		return false
	_pending.clear()
	return true

func estimates() -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for e: Dictionary in _entries.values():
		out.append(e.duplicate())
	return out

func _configuration() -> Dictionary:
	return {"id":_id,"capacity":_capacity,"alpha":_alpha,"exploration":_exploration,"prior":_prior}

func checkpoint() -> Dictionary:
	if _capacity == 0:
		return {}
	return {"version":1,"config":_configuration(),"rng":_rng.state,"serial":_serial,"pending":_pending.duplicate(),"entries":estimates()}

func restore_checkpoint(data: Dictionary) -> bool:
	if _capacity == 0 or data.get("version") != 1 or data.get("config") != _configuration() or not data.get("rng") is int or not data.get("serial") is int or data["serial"] < 0 or not data.get("pending") is Dictionary or not data.get("entries") is Array or data["entries"].size() > _capacity:
		return false
	var entries: Dictionary = {}
	for e: Variant in data["entries"]:
		if not e is Dictionary or not _label(e.get("context")) or not _label(e.get("action")) or not _unit(e.get("value")) or not e.get("count") is int or e["count"] < 1:
			return false
		var k: String = _key(e["context"],e["action"])
		if entries.has(k):
			return false
		entries[k] = e.duplicate()
	var pending: Dictionary = data["pending"]
	if not pending.is_empty() and (data["serial"] < 1 or pending.get("token") != data["serial"] or not _label(pending.get("context")) or not _label(pending.get("action"))):
		return false
	_entries = entries
	_pending = pending.duplicate()
	_serial = data["serial"]
	_rng.state = data["rng"]
	return true
