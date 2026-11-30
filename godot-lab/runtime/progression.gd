extends RefCounted
var _nodes: Dictionary = {}
var _order: Array[String] = []
var _unlocked: Dictionary = {}
var revision: int = 0

static func _id(v: Variant) -> bool:
	return v is String and not v.is_empty() and v.length() <= 160

func configure(definitions: Array[Dictionary]) -> bool:
	if definitions.size() > 10000:
		return false
	var nodes: Dictionary = {}
	var degree: Dictionary = {}
	var children: Dictionary = {}
	for d: Dictionary in definitions:
		var key: Variant = d.get("id")
		var req: Variant = d.get("requires",[])
		var cost: Variant = d.get("cost",0)
		if not _id(key) or nodes.has(key) or not req is Array or req.size() > 256 or not cost is int or cost < 0:
			return false
		var seen: Dictionary = {}
		for parent: Variant in req:
			if not _id(parent) or seen.has(parent):
				return false
			seen[parent] = true
		var sorted: Array = req.duplicate()
		sorted.sort()
		nodes[key] = {"requires":sorted,"cost":cost}
		degree[key] = req.size()
		children[key] = []
	for key: String in nodes:
		for parent: String in nodes[key]["requires"]:
			if not nodes.has(parent):
				return false
			children[parent].append(key)
	var order: Array[String] = []
	for key: String in nodes:
		if degree[key] == 0:
			order.append(key)
	var cursor: int = 0
	while cursor < order.size():
		var key: String = order[cursor]
		cursor += 1
		for child: String in children[key]:
			degree[child] -= 1
			if degree[child] == 0:
				order.append(child)
	if order.size() != nodes.size():
		return false
	_nodes = nodes
	_order = order
	_unlocked.clear()
	revision = 0
	return true

func has(key: String) -> bool:
	return _unlocked.has(key)

func inspect(key: String) -> Dictionary:
	if not _nodes.has(key):
		return {"status":"unknown"}
	var missing: Array[String] = []
	for parent: String in _nodes[key]["requires"]:
		if not has(parent):
			missing.append(parent)
	return {"status":"unlocked" if has(key) else ("ready" if missing.is_empty() else "blocked"),"missing":missing,"cost":_nodes[key]["cost"],"revision":revision}

func available() -> Array[String]:
	var out: Array[String] = []
	for key: String in _order:
		if inspect(key)["status"] == "ready":
			out.append(key)
	return out

func unlock(key: String, expected_revision: int = -1) -> Dictionary:
	if expected_revision != -1 and expected_revision != revision:
		return {"status":"stale","revision":revision}
	var p: Dictionary = inspect(key)
	if p["status"] != "ready":
		return p
	if revision >= 9223372036854775806:
		return {"status":"overflow","revision":revision}
	_unlocked[key] = true
	revision += 1
	return {"status":"unlocked","id":key,"revision":revision,"cost":p["cost"]}

func checkpoint() -> Dictionary:
	var unlocked: Array = _unlocked.keys()
	unlocked.sort()
	return {"version":1,"definitions":_nodes.duplicate(true),"revision":revision,"unlocked":unlocked}

func restore_checkpoint(saved: Dictionary) -> bool:
	if saved.get("version") != 1 or saved.get("definitions") != _nodes or not saved.get("revision") is int or saved["revision"] < 0 or not saved.get("unlocked") is Array or saved["unlocked"].size() > _nodes.size() or saved["revision"] < saved["unlocked"].size():
		return false
	var next: Dictionary = {}
	for key: Variant in saved["unlocked"]:
		if not _id(key) or not _nodes.has(key) or next.has(key):
			return false
		next[key] = true
	for key: String in next:
		for parent: String in _nodes[key]["requires"]:
			if not next.has(parent):
				return false
	_unlocked = next
	revision = saved["revision"]
	return true
