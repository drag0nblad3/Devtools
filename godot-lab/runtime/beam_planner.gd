extends RefCounted
## Sliced bounded forward lookahead for trusted pure game adapters.
## State dictionaries must contain only value data. Actions are unique String IDs.
var status: String = "pending"
var evaluations: int = 0
var completed_depth: int = 0
var _actions: Callable
var _apply: Callable
var _evaluate: Callable
var _depth: int
var _width: int
var _limit: int
var _branch_limit: int
var _beam: Array[Dictionary] = []
var _next: Array[Dictionary] = []
var _entry: int = 0
var _action_index: int = 0
var _choices: Array = []
var _loaded: bool = false
var _serial: int = 1

func _init(initial: Dictionary, actions: Callable, apply: Callable, evaluate: Callable, depth: int = 3, width: int = 8, limit: int = 1000, branch_limit: int = 128) -> void:
	if not actions.is_valid() or not apply.is_valid() or not evaluate.is_valid() or depth < 1 or depth > 20 or width < 1 or width > 256 or limit < 1 or limit > 1000000 or branch_limit < 1 or branch_limit > 1024:
		status = "invalid"
		return
	_actions = actions
	_apply = apply
	_evaluate = evaluate
	_depth = depth
	_width = width
	_limit = limit
	_branch_limit = branch_limit
	var value: Variant = _evaluate.call(initial.duplicate(true))
	if not _valid_score(value):
		status = "invalid"
		return
	evaluations = 1
	_beam.append({"state": initial.duplicate(true), "actions": [], "score": float(value), "order": 0})

func _valid_score(value: Variant) -> bool:
	return (value is int or value is float) and is_finite(float(value))

func _better(a: Dictionary, b: Dictionary) -> bool:
	return a["score"] > b["score"] or (a["score"] == b["score"] and a["order"] < b["order"])

func _retain(candidate: Dictionary) -> void:
	# Keep at most width candidates, avoiding a full branching-factor-sized layer.
	if _next.size() == _width and not _better(candidate, _next.back()):
		return
	var low: int = 0
	var high: int = _next.size()
	while low < high:
		var middle: int = (low + high) >> 1
		if _better(candidate, _next[middle]):
			high = middle
		else:
			low = middle + 1
	_next.insert(low, candidate)
	if _next.size() > _width:
		_next.pop_back()

func step(work: int = 64) -> String:
	for _i: int in range(maxi(0, work)):
		if status != "pending":
			break
		if _entry >= _beam.size():
			_beam = _next
			_next = []
			_entry = 0
			_loaded = false
			completed_depth += 1
			if completed_depth >= _depth:
				status = "complete"
				break
			continue
		var item: Dictionary = _beam[_entry]
		if not _loaded:
			var raw: Variant = _actions.call(item["state"].duplicate(true))
			if not raw is Array or raw.size() > _branch_limit:
				status = "invalid"
				break
			var seen: Dictionary = {}
			for id: Variant in raw:
				if not id is String or id.is_empty() or seen.has(id):
					status = "invalid"
					break
				seen[id] = true
			if status == "invalid":
				break
			_choices = raw
			_action_index = 0
			_loaded = true
			if _choices.is_empty():
				_retain(item)
				_entry += 1
				_loaded = false
			continue
		if evaluations >= _limit:
			status = "budget"
			break
		var action: String = _choices[_action_index]
		var state: Variant = _apply.call(item["state"].duplicate(true), action)
		if not state is Dictionary:
			status = "invalid"
			break
		var score: Variant = _evaluate.call(state.duplicate(true))
		if not _valid_score(score):
			status = "invalid"
			break
		var path: Array = item["actions"].duplicate()
		path.append(action)
		_retain({"state": state.duplicate(true), "actions": path, "score": float(score), "order": _serial})
		_serial += 1
		evaluations += 1
		_action_index += 1
		if _action_index >= _choices.size():
			_entry += 1
			_loaded = false
	return status

func result() -> Dictionary:
	if _beam.is_empty():
		return {"status": status, "actions": [], "score": null, "evaluations": evaluations, "completed_depth": completed_depth}
	var best: Dictionary = _beam[0]
	return {"status": status, "actions": best["actions"].duplicate(), "score": best["score"], "evaluations": evaluations, "completed_depth": completed_depth}
