extends SceneTree
const Behavior = preload("res://runtime/behavior_tree.gd")

func _next(tree: RefCounted, condition: Callable, budget: int = 1) -> Dictionary:
	while true:
		var r: Dictionary = tree.advance(budget,condition)
		if r["used"] > budget:
			return {"status":"invalid"}
		if r["status"] != "budget":
			return r
	return {}

func _initialize() -> void:
	var t := Behavior.new()
	var nodes: Array[Dictionary] = [
		{"id":"root","type":"selector","children":["escape","work"]},
		{"id":"escape","type":"sequence","children":["danger","run"]},
		{"id":"danger","type":"condition","name":"danger"},
		{"id":"run","type":"action","name":"retreat"},
		{"id":"work","type":"sequence","children":["ready","act"]},
		{"id":"ready","type":"condition","name":"ready"},
		{"id":"act","type":"action","name":"gather"}]
	if not t.configure("root",nodes):
		quit(1)
		return
	var q: Dictionary = _next(t,func(name: String) -> bool: return name == "ready")
	if q.get("action") != "gather" or t.advance(1,func(_name: String) -> bool: return false)["status"] != "awaiting_receipt" or t.acknowledge(q["token"]+1,true) or not t.acknowledge(q["token"],true):
		quit(1)
		return
	if _next(t,func(_name: String) -> bool: return false)["status"] != "success" or not t.reset():
		quit(1)
		return
	q = _next(t,func(_name: String) -> bool: return true)
	if q.get("action") != "retreat" or not t.acknowledge(q["token"],false):
		quit(1)
		return
	q = _next(t,func(_name: String) -> bool: return true)
	if q.get("action") != "gather" or not t.cancel(q["token"]) or t.acknowledge(q["token"],true):
		quit(1)
		return
	var deep: Array[Dictionary] = []
	for i: int in range(5000):
		deep.append({"id":str(i),"type":"sequence","children":[str(i+1)]} if i < 4999 else {"id":str(i),"type":"condition","name":"ok"})
	if not t.configure("0",deep) or _next(t,func(_name: String) -> bool: return true,17)["status"] != "success":
		quit(1)
		return
	print("DEVTOOLS_BEHAVIOR_TREE_OK depth=5000")
	quit(0)
