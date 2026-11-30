extends SceneTree
const Mind = preload("res://runtime/local_agent.gd")
const Clock = preload("res://runtime/agent_clock.gd")
const Ledger = preload("res://runtime/resource_ledger.gd")
const Leases = preload("res://runtime/resource_leases.gd")
const Need = preload("res://runtime/needs.gd")
var _ledger := Ledger.new()
var _leases := Leases.new()
var _minds: Dictionary = {}
var _needs: Dictionary = {}
var _success: int = 0
var _conflict: int = 0
var _unknown: int = 0
var _failed: bool = false

func _decide(ctx: Dictionary) -> Dictionary:
	var id: String = ctx["id"]
	var now: float = float(ctx["now"])
	var mind: RefCounted = _minds[id]
	var needs: RefCounted = _needs[id]
	if needs.advance(now)["status"] != "complete":
		_failed = true
		return {"done":true}
	if not mind.view(now)["facts"].get("known",false):
		_unknown += 1
		return {"delay":1}
	var goals: Array[Dictionary] = [{"id":"feed","legal":true,"features":{"value":1.0},"target":{"fed":true}}]
	var actions: Array[Dictionary] = [{"id":"gather","requires":{"known":true,"fed":false},"effects":{"fed":true},"cost":1.0}]
	var result: Dictionary = mind.begin(now,goals,actions)
	if result["status"] == "planning":
		result = mind.advance_plan(now,8)
	if result["status"] != "proposed":
		_failed = true
		return {"done":true}
	var resources: Array[String] = ["station"]
	var claim: Dictionary = _leases.claim(id,resources,1)
	if claim["status"] == "conflict":
		_conflict += 1
		if not mind.acknowledge(result["token"],false,{"fed":false},now):
			_failed = true
		return {"delay":1}
	if claim["status"] != "granted":
		_failed = true
		return {"done":true}
	var success: bool = _ledger.transfer("station",id,"food",1)["status"] == "committed"
	if success:
		_success += 1
		var effects: Array[Dictionary] = [{"id":"energy","delta":0.125}]
		if needs.advance(now,effects)["status"] != "complete":
			_failed = true
	if not mind.acknowledge(result["token"],success,{"fed":success},now) or not success:
		_failed = true
	mind.observe({"fed":false},now)
	return {"delay":1}

func _initialize() -> void:
	var clock := Clock.new(3)
	_ledger.define("station","food",4)
	for id: String in ["a","b","c"]:
		_ledger.define(id,"food")
		var mind := Mind.new(id,{"value":1.0},19)
		var needs := Need.new()
		var definitions: Array[Dictionary] = [{"id":"energy","rate":-0.125,"low":0.25,"high":0.75}]
		if not needs.configure(definitions) or not mind.observe({"fed":false},0.0) or not clock.add(id,0,1,_decide):
			quit(1)
			return
		_minds[id] = mind
		_needs[id] = needs
	_minds["a"].observe({"known":true},0.0)
	_minds["b"].observe({"known":true},0.0)
	for tick: int in range(4):
		_leases.advance(tick)
		var report: Dictionary = clock.run(tick,3)
		if report["due_remaining"] or report["records"].size() != 3:
			_failed = true
	if _failed or _success != 4 or _conflict != 4 or _unknown != 4 or _ledger.account("station","food")["balance"] != 0 or _ledger.account("c","food")["balance"] != 0 or _minds["c"].view(4.0)["facts"].has("known"):
		push_error("local adapter receipt or privacy failure")
		quit(1)
		return
	var total: int = 0
	for account: Dictionary in _ledger.snapshot():
		total += account["balance"]
	var restored := Ledger.new()
	var restored_leases := Leases.new()
	if total != 4 or not restored.restore_checkpoint(_ledger.checkpoint()) or not restored_leases.restore_checkpoint(_leases.checkpoint()) or restored.checkpoint() != _ledger.checkpoint() or restored_leases.checkpoint() != _leases.checkpoint():
		quit(1)
		return
	print("DEVTOOLS_ECOLOGY_ADAPTER_OK successes=",_success," conflicts=",_conflict," unknown=",_unknown)
	quit(0)
