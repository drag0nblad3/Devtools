extends RefCounted
## One mind per agent. Private by convention; no scene or global team data.
const Fact = preload("res://runtime/fact_planner.gd")
const Utility = preload("res://runtime/utility_ai.gd")
var valid: bool = false
var _id: String
var _weights: Dictionary
var _rng := RandomNumberGenerator.new()
var _half_life: float
var _max_age: float
var _threshold: float
var _temperature: float
var _switch_margin: float
var _capacity: int
var _time: float = 0.0
var _memory: Dictionary = {}
var _goal: String = ""
var _model: Array[Dictionary] = []
var _remaining: Array[String] = []
var _signature: String = ""
var _expected: String = ""
var _planner: RefCounted
var _token: int = 0
var _pending: int = 0
var _pending_expected: String = ""

func _init(id: String, weights: Dictionary, seed_value: int = 1, half_life: float = 10.0, max_age: float = 60.0, threshold: float = 0.25, temperature: float = 0.0, switch_margin: float = 0.1, capacity: int = 128) -> void:
	if id.is_empty() or not is_finite(half_life) or half_life <= 0.0 or not is_finite(max_age) or max_age < 0.0 or not is_finite(threshold) or threshold < 0.0 or threshold > 1.0 or not is_finite(switch_margin) or switch_margin < 0.0 or capacity < 1 or capacity > 128:
		return
	var empty: Array[Dictionary] = []
	if Utility.choose(empty,weights,temperature)["status"] == "invalid":
		return
	_id = id
	_weights = weights.duplicate(true)
	_rng.seed = seed_value ^ hash(id)
	_half_life = half_life
	_max_age = max_age
	_threshold = threshold
	_temperature = temperature
	_switch_margin = switch_margin
	_capacity = capacity
	valid = true

func _advance(now: float) -> bool:
	if not valid or not is_finite(now) or now < _time:
		return false
	_time = now
	for k: String in _memory.keys():
		if now - float(_memory[k]["observed_at"]) > _max_age:
			_memory.erase(k)
	return true

func _record(k: String, value: Variant, observed_at: float, confidence: float, source: String, direct: bool) -> bool:
	if _time - observed_at > _max_age:
		return false
	if _memory.has(k):
		var old: Dictionary = _memory[k]
		if old["observed_at"] > observed_at or (old["observed_at"] == observed_at and ((old["direct"] and not direct) or (old["direct"] == direct and old["confidence"] > confidence))):
			return false
	_memory.erase(k)
	_memory[k] = {"key":k,"value":value,"observed_at":observed_at,"confidence":confidence,"source":source,"direct":direct}
	if _memory.size() > _capacity:
		_memory.erase(_memory.keys()[0])
	return true

func observe(facts: Dictionary, now: float, confidence: float = 1.0) -> bool:
	if not Fact.valid_facts(facts) or not is_finite(confidence) or confidence < 0.0 or confidence > 1.0 or not _advance(now):
		return false
	for k: String in facts:
		_record(k,facts[k],now,confidence,_id,true)
	return true

func report(k: String, now: float) -> Dictionary:
	if not _advance(now) or not _memory.has(k):
		return {}
	var b: Dictionary = _memory[k].duplicate()
	b.erase("direct")
	b["sender"] = _id
	return b

func receive(message: Dictionary, now: float, trust: float = 1.0) -> bool:
	var k: Variant = message.get("key")
	var source: Variant = message.get("source")
	var sender: Variant = message.get("sender")
	var time: Variant = message.get("observed_at")
	var confidence: Variant = message.get("confidence")
	if not k is String or not Fact.valid_facts({k:message.get("value")}) or not message.has("value") or not source is String or source.is_empty() or not sender is String or sender.is_empty() or not (time is int or time is float) or not is_finite(float(time)) or time < 0.0 or time > now or not (confidence is int or confidence is float) or not is_finite(float(confidence)) or confidence < 0.0 or confidence > 1.0 or not is_finite(trust) or trust < 0.0 or trust > 1.0 or not _advance(now):
		return false
	return _record(k,message["value"],float(time),float(confidence)*trust,source,false)

func view(now: float) -> Dictionary:
	if not _advance(now):
		return {}
	var facts: Dictionary = {}
	var beliefs: Array[Dictionary] = []
	for k: String in _memory:
		var b: Dictionary = _memory[k].duplicate()
		b["age"] = now - float(b["observed_at"])
		b["confidence"] = float(b["confidence"]) * pow(2.0,-float(b["age"])/_half_life)
		beliefs.append(b)
		if b["confidence"] >= _threshold:
			facts[k] = b["value"]
	return {"id":_id,"facts":facts,"beliefs":beliefs,"intention":_goal}

func _clear_plan() -> void:
	_goal = ""
	_remaining.clear()
	_planner = null
	_signature = ""
	_expected = ""

## Model is produced by caller using view(now), not authoritative world state.
func begin(now: float, goals: Array[Dictionary], actions: Array[Dictionary], max_expansions: int = 1000, max_states: int = 5000) -> Dictionary:
	var local := view(now)
	if local.is_empty():
		return {"status":"invalid"}
	if _pending != 0:
		return {"status":"awaiting_result","token":_pending}
	if _planner != null:
		return {"status":"planning"}
	for g: Dictionary in goals:
		if not g.get("target") is Dictionary or not Fact.valid_facts(g["target"]):
			return {"status":"invalid"}
	var choice := Utility.choose(goals,_weights,_temperature,3,INF,_rng)
	if choice["status"] != "selected":
		_clear_plan()
		return choice
	var selected: Dictionary = choice["selected"]
	var ranked: Array = choice["ranked"]
	for item: Dictionary in ranked:
		if item["id"] == _goal and float(ranked[0]["score"])-float(item["score"]) <= _switch_margin:
			selected = item
			break
	var goal: Dictionary = {}
	for g: Dictionary in goals:
		if g["id"] == selected["id"]:
			goal = g
			break
	var facts: Dictionary = local["facts"]
	if Fact.matches(facts,goal["target"]):
		_clear_plan()
		return {"status":"goal_met","goal":goal["id"]}
	var signature: String = JSON.stringify({"target":goal["target"],"actions":actions},"",true,true)
	var knowledge: String = Fact.key(facts)
	if _goal == goal["id"] and _signature == signature and _expected == knowledge and not _remaining.is_empty():
		return _propose(facts,true,0)
	_clear_plan()
	_goal = goal["id"]
	_signature = signature
	_expected = knowledge
	_model = actions.duplicate(true)
	_planner = Fact.new(facts,goal["target"],_model,max_expansions,max_states)
	return {"status":"planning","goal":_goal}

func advance_plan(now: float, work: int = 32) -> Dictionary:
	if _planner == null:
		return {"status":"no_plan"}
	var local := view(now)
	if local.is_empty():
		return {"status":"invalid"}
	var facts: Dictionary = local["facts"]
	if Fact.key(facts) != _expected:
		_clear_plan()
		return {"status":"invalidated"}
	_planner.step(work)
	if _planner.status == "pending":
		return {"status":"planning","goal":_goal,"expanded":_planner.expanded}
	var result: Dictionary = _planner.result()
	_planner = null
	if result["status"] != "found":
		_clear_plan()
		return result
	_remaining.assign(result["actions"])
	return _propose(facts,false,int(result["expanded"]))

func _propose(facts: Dictionary, reused: bool, expanded: int) -> Dictionary:
	if not _remaining.is_empty():
		for a: Dictionary in _model:
			if a["id"] != _remaining[0] or not Fact.matches(facts,a["requires"]):
				continue
			var predicted: Dictionary = facts.duplicate()
			predicted.merge(a["effects"],true)
			_token += 1
			_pending = _token
			_pending_expected = Fact.key(predicted)
			return {"status":"proposed","token":_pending,"goal":_goal,"action":a["id"],"plan":_remaining.duplicate(),"reused":reused,"expanded":expanded}
	_clear_plan()
	return {"status":"invalidated"}

func acknowledge(token: int, success: bool, observations: Dictionary, now: float) -> bool:
	if _pending == 0 or token != _pending or not observe(observations,now):
		return false
	if success:
		_remaining.pop_front()
		_expected = _pending_expected
	else:
		_clear_plan()
	_pending = 0
	return true

func cancel() -> void:
	_pending = 0
	_clear_plan()

## Save only at a planning boundary. A pending execution receipt is preserved.
## Restore into an existing agent with identical configuration.
func _configuration() -> Dictionary:
	return {"id":_id,"weights":_weights.duplicate(true),"half_life":_half_life,"max_age":_max_age,"threshold":_threshold,"temperature":_temperature,"switch_margin":_switch_margin,"capacity":_capacity}

func checkpoint() -> Dictionary:
	if not valid or _planner != null:
		return {}
	var beliefs: Array[Dictionary] = []
	for k: String in _memory:
		beliefs.append(_memory[k].duplicate(true))
	return {"version":1,"config":_configuration(),"time":_time,"rng":_rng.state,"beliefs":beliefs,"goal":_goal,"model":_model.duplicate(true),"remaining":_remaining.duplicate(),"signature":_signature,"expected":_expected,"token":_token,"pending":_pending,"pending_expected":_pending_expected}

func restore_checkpoint(data: Dictionary) -> bool:
	if not valid or data.get("version") != 1 or data.get("config") != _configuration():
		return false
	var time: Variant = data.get("time")
	var rng: Variant = data.get("rng")
	var beliefs: Variant = data.get("beliefs")
	var goal: Variant = data.get("goal")
	var model: Variant = data.get("model")
	var remaining: Variant = data.get("remaining")
	var signature: Variant = data.get("signature")
	var expected: Variant = data.get("expected")
	var token: Variant = data.get("token")
	var pending: Variant = data.get("pending")
	var pending_expected: Variant = data.get("pending_expected")
	if not (time is int or time is float) or not is_finite(float(time)) or time < 0 or not rng is int or not beliefs is Array or beliefs.size() > _capacity or not goal is String or not model is Array or model.size() > 512 or not remaining is Array or remaining.size() > 200000 or not signature is String or not expected is String or not token is int or token < 0 or not pending is int or pending < 0 or (pending != 0 and pending != token) or not pending_expected is String:
		return false
	var memory: Dictionary = {}
	for b: Variant in beliefs:
		if not b is Dictionary:
			return false
		var k: Variant = b.get("key")
		var observed: Variant = b.get("observed_at")
		var confidence: Variant = b.get("confidence")
		var source: Variant = b.get("source")
		var direct: Variant = b.get("direct")
		if not k is String or memory.has(k) or not b.has("value") or not Fact.valid_facts({k:b["value"]}) or not (observed is int or observed is float) or not is_finite(float(observed)) or observed < 0 or observed > time or time-observed > _max_age or not (confidence is int or confidence is float) or not is_finite(float(confidence)) or confidence < 0 or confidence > 1 or not source is String or source.is_empty() or not direct is bool or (direct and source != _id):
			return false
		memory[k] = b.duplicate(true)
	var actions: Array[Dictionary] = []
	var ids: Dictionary = {}
	for a: Variant in model:
		if not a is Dictionary or not a.get("id") is String or a["id"].is_empty() or ids.has(a["id"]) or not a.get("requires") is Dictionary or not a.get("effects") is Dictionary or not Fact.valid_facts(a["requires"]) or not Fact.valid_facts(a["effects"]):
			return false
		var cost: Variant = a.get("cost")
		if not (cost is int or cost is float) or not is_finite(float(cost)) or cost <= 0 or cost > 1.0e12:
			return false
		ids[a["id"]] = true
		actions.append(a.duplicate(true))
	var plan: Array[String] = []
	for a: Variant in remaining:
		if not a is String or not ids.has(a):
			return false
		plan.append(a)
	if (goal.is_empty() and (not plan.is_empty() or pending != 0)) or (pending != 0 and (plan.is_empty() or pending_expected.is_empty())):
		return false
	# Commit after every field has been validated.
	_time = float(time)
	_rng.state = rng
	_memory = memory
	_goal = goal
	_model = actions
	_remaining = plan
	_signature = signature
	_expected = expected
	_token = token
	_pending = pending
	_pending_expected = pending_expected
	_planner = null
	return true
