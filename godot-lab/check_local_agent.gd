extends SceneTree
const Agent = preload("res://runtime/local_agent.gd")
const Fact = preload("res://runtime/fact_planner.gd")

func run_plan(a: RefCounted, now: float, goals: Array[Dictionary], actions: Array[Dictionary]) -> Dictionary:
	var r: Dictionary = a.begin(now,goals,actions)
	while r["status"] == "planning":
		r = a.advance_plan(now,1)
	return r

func _initialize() -> void:
	var goals: Array[Dictionary] = [{"id":"explore","legal":true,"features":{"value":1.0},"target":{"done":true}}]
	var actions: Array[Dictionary] = [{"id":"investigate","requires":{"known":true},"effects":{"investigated":true},"cost":1.0},{"id":"finish","requires":{"investigated":true},"effects":{"done":true},"cost":1.0},{"id":"shortcut","requires":{"known":true},"effects":{"done":true},"cost":9.0}]
	var a := Agent.new("a",{"value":1.0})
	var b := Agent.new("b",{"value":1.0})
	if not a.observe({"known":true},0.0):
		quit(1)
		return
	var first := run_plan(a,0.0,goals,actions)
	var unknown := run_plan(b,0.0,goals,actions)
	if first["status"] != "proposed" or first["action"] != "investigate" or unknown["status"] != "unreachable":
		push_error("Private knowledge or cost optimality failed")
		quit(1)
		return
	if not b.receive(a.report("known",0.0),1.0,0.8):
		quit(1)
		return
	var shared := run_plan(b,1.0,goals,actions)
	if shared["action"] != "investigate" or not a.acknowledge(first["token"],true,{"investigated":true},1.0):
		quit(1)
		return
	var reused := run_plan(a,1.0,goals,actions)
	if reused["action"] != "finish" or not reused["reused"] or not a.acknowledge(reused["token"],true,{},2.0) or a.view(2.0)["facts"].has("done"):
		push_error("Plan reuse or false knowledge failed")
		quit(1)
		return
	var c := Agent.new("c",{"value":1.0})
	c.observe({"known":true},0.0)
	c.begin(0.0,goals,actions)
	c.observe({"known":false},1.0)
	if c.advance_plan(1.0)["status"] != "invalidated":
		push_error("Local plan invalidation failed")
		quit(1)
		return
	var low := Fact.new({"known":true},{"done":true},actions,0)
	low.step(1)
	if low.status != "budget":
		quit(1)
		return
	print("DEVTOOLS_LOCAL_AGENT_OK")
	quit(0)
