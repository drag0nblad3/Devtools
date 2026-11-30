extends RefCounted
## Iterative memory tree. Only the caller may execute proposed actions.
var _nodes: Dictionary = {}
var _root: String = ""
var _stack: Array[Dictionary] = []
var _out: int = -1
var _terminal: int = -1
var _serial: int = 0
var _pending: Dictionary = {}
var _running: bool = false

func _label(value: Variant) -> bool:
	return value is String and not value.is_empty() and value.length() <= 120

func configure(root: String, nodes: Array[Dictionary]) -> bool:
	if _running or not _pending.is_empty() or not _label(root) or nodes.is_empty() or nodes.size() > 10000:
		return false
	var by: Dictionary = {}
	var parents: Dictionary = {}
	for n: Dictionary in nodes:
		var id: Variant = n.get("id")
		var kind: Variant = n.get("type")
		if not _label(id) or by.has(id) or not kind in ["sequence","selector","condition","action"]:
			return false
		if kind in ["sequence","selector"]:
			var children: Variant = n.get("children")
			if not children is Array or children.is_empty() or children.size() > 10000:
				return false
			for child: Variant in children:
				if not _label(child) or parents.has(child):
					return false
				parents[child] = id
			by[id] = {"type":kind,"children":children.duplicate()}
		else:
			if not _label(n.get("name")):
				return false
			by[id] = {"type":kind,"name":n["name"]}
	if not by.has(root) or parents.has(root):
		return false
	for id: String in parents:
		if not by.has(id):
			return false
	var todo: Array[String] = [root]
	var visited: Dictionary = {}
	while not todo.is_empty():
		var id: String = todo.pop_back()
		if visited.has(id):
			return false
		visited[id] = true
		for child: String in by[id].get("children",[]):
			todo.append(child)
	if visited.size() != by.size():
		return false
	_nodes = by
	_root = root
	return reset()

func _finish(success: bool) -> void:
	_stack.pop_back()
	_out = int(success)

func advance(budget: int, condition: Callable) -> Dictionary:
	if _running or _root.is_empty() or budget < 1 or budget > 100000 or not condition.is_valid():
		return {"status":"invalid","used":0}
	if not _pending.is_empty():
		var wait: Dictionary = _pending.duplicate()
		wait["status"] = "awaiting_receipt"
		wait["used"] = 0
		return wait
	if _terminal >= 0:
		return {"status":"success" if _terminal == 1 else "failure","used":0}
	_running = true
	var used: int = 0
	while used < budget:
		used += 1
		if _out >= 0:
			var success: bool = _out == 1
			_out = -1
			if _stack.is_empty():
				_terminal = int(success)
				_running = false
				return {"status":"success" if success else "failure","used":used}
			var parent: Dictionary = _stack.back()
			var kind: String = _nodes[parent["id"]]["type"]
			if (kind == "sequence" and not success) or (kind == "selector" and success):
				_finish(success)
			else:
				parent["index"] += 1
			continue
		var frame: Dictionary = _stack.back()
		var n: Dictionary = _nodes[frame["id"]]
		if n["type"] in ["sequence","selector"]:
			if frame["index"] == n["children"].size():
				_finish(n["type"] == "sequence")
			else:
				_stack.append({"id":n["children"][frame["index"]],"index":0})
		elif n["type"] == "condition":
			var result: Variant = condition.call(n["name"])
			if not result is bool:
				_running = false
				return {"status":"invalid_condition","used":used}
			_finish(result)
		else:
			if _serial >= 9223372036854775806:
				_running = false
				return {"status":"token_exhausted","used":used}
			_serial += 1
			_pending = {"token":_serial,"node":frame["id"],"action":n["name"]}
			var proposal: Dictionary = _pending.duplicate()
			proposal["status"] = "proposed"
			proposal["used"] = used
			_running = false
			return proposal
	_running = false
	return {"status":"budget","used":used}

func acknowledge(token: int, success: bool) -> bool:
	if _running or _pending.is_empty() or token != _pending["token"]:
		return false
	_pending.clear()
	_finish(success)
	return true

func reset() -> bool:
	if _running or _root.is_empty() or not _pending.is_empty():
		return false
	_stack = [{"id":_root,"index":0}]
	_out = -1
	_terminal = -1
	return true

func cancel(token: int) -> bool:
	if _running or _pending.is_empty() or token != _pending["token"]:
		return false
	_pending.clear()
	return reset()

func view() -> Dictionary:
	var path: Array[String] = []
	for frame: Dictionary in _stack:
		path.append(frame["id"])
	return {"path":path,"pending":_pending.duplicate(),"terminal":_terminal}
