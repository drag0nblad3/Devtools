extends RefCounted
## Bounded uniform-cost planning on explicit primitive facts.
## Unknown facts never satisfy a false precondition.
var status: String = "pending"
var expanded: int = 0
var _states: Array[Dictionary] = []
var _index: Dictionary = {}
var _heap: Array[Array] = []
var _actions: Array[Dictionary] = []
var _goal: Dictionary
var _limit: int
var _max_states: int
var _winner: int = -1

static func valid_facts(facts: Dictionary) -> bool:
	if facts.size() > 128:
		return false
	for k: Variant in facts:
		if not k is String or k.is_empty() or k.length() > 120:
			return false
		var v: Variant = facts[k]
		if v != null and not v is bool and not v is String and not v is int and not v is float:
			return false
		if v is float and not is_finite(v):
			return false
	return true

static func matches(facts: Dictionary, required: Dictionary) -> bool:
	for k: String in required:
		if not facts.has(k) or facts[k] != required[k]:
			return false
	return true

static func key(facts: Dictionary) -> String:
	return JSON.stringify(facts, "", true, true)

func _init(initial: Dictionary, goal: Dictionary, actions: Array[Dictionary], limit: int = 1000, max_states: int = 5000) -> void:
	if not valid_facts(initial) or not valid_facts(goal) or actions.size() > 512 or limit < 0 or limit > 1000000 or max_states < 1 or max_states > 200000:
		status = "invalid"
		return
	var seen: Dictionary = {}
	for a: Dictionary in actions:
		var id: Variant = a.get("id")
		var requires: Variant = a.get("requires")
		var effects: Variant = a.get("effects")
		var cost: Variant = a.get("cost")
		if not id is String or id.is_empty() or seen.has(id) or not requires is Dictionary or not effects is Dictionary or not valid_facts(requires) or not valid_facts(effects) or not (cost is int or cost is float) or not is_finite(float(cost)) or float(cost) <= 0.0 or float(cost) > 1.0e12:
			status = "invalid"
			return
		seen[id] = true
	_goal = goal.duplicate(true)
	_actions = actions.duplicate(true)
	_limit = limit
	_max_states = max_states
	_states.append({"facts": initial.duplicate(true), "cost": 0.0, "parent": -1, "action": ""})
	_index[key(initial)] = 0
	_push(0, 0.0)

func _less(a: Array, b: Array) -> bool:
	return a[0] < b[0] or (a[0] == b[0] and a[1] < b[1])

func _push(id: int, cost: float) -> void:
	var item: Array = [cost,id]
	var i: int = _heap.size()
	_heap.append(item)
	while i > 0:
		var p: int = (i - 1) >> 1
		if not _less(item,_heap[p]):
			break
		_heap[i] = _heap[p]
		i = p
	_heap[i] = item

func _pop() -> Array:
	var first: Array = _heap[0]
	var last: Array = _heap.pop_back()
	if not _heap.is_empty():
		var i: int = 0
		while i * 2 + 1 < _heap.size():
			var j: int = i * 2 + 1
			if j + 1 < _heap.size() and _less(_heap[j+1],_heap[j]):
				j += 1
			if not _less(_heap[j],last):
				break
			_heap[i] = _heap[j]
			i = j
		_heap[i] = last
	return first

func step(work: int = 32) -> String:
	for _i: int in range(maxi(0,work)):
		if status != "pending":
			break
		if _heap.is_empty():
			status = "unreachable"
			break
		if expanded >= _limit:
			status = "budget"
			break
		var item := _pop()
		var id: int = item[1]
		var entry: Dictionary = _states[id]
		if float(item[0]) != float(entry["cost"]):
			continue
		expanded += 1
		if matches(entry["facts"],_goal):
			_winner = id
			status = "found"
			break
		for a: Dictionary in _actions:
			if not matches(entry["facts"],a["requires"]):
				continue
			var next: Dictionary = entry["facts"].duplicate()
			next.merge(a["effects"],true)
			if not valid_facts(next):
				status = "invalid"
				break
			var signature: String = key(next)
			var n: int = _index.get(signature,-1)
			if n < 0:
				if _states.size() >= _max_states:
					status = "budget"
					break
				n = _states.size()
				_index[signature] = n
				_states.append({"facts": next, "cost": INF, "parent": -1, "action": ""})
			var cost: float = float(entry["cost"]) + float(a["cost"])
			if cost < float(_states[n]["cost"]):
				_states[n]["cost"] = cost
				_states[n]["parent"] = id
				_states[n]["action"] = a["id"]
				_push(n,cost)
	return status

func result() -> Dictionary:
	var actions: Array[String] = []
	if status == "found":
		var at: int = _winner
		while _states[at]["parent"] != -1:
			actions.append(_states[at]["action"])
			at = _states[at]["parent"]
		actions.reverse()
	return {"status":status,"actions":actions,"cost":_states[_winner]["cost"] if status == "found" else null,"expanded":expanded,"states":_states.size()}
