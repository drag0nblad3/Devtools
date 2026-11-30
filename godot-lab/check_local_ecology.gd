extends SceneTree
const Ledger = preload("res://runtime/resource_ledger.gd")
const Leases = preload("res://runtime/resource_leases.gd")
const Learner = preload("res://runtime/individual_learning.gd")
const NeedsModel = preload("res://runtime/needs.gd")
const Field = preload("res://runtime/sparse_field.gd")

const COUNT: int = 120
const STATIONS: int = 12
const TICKS: int = 24
const STOCK: int = 20
const SEED_VALUE: int = 73

func _make() -> Dictionary:
	var ledger := Ledger.new(COUNT+STATIONS)
	var leases := Leases.new(COUNT)
	var field := Field.new()
	if not field.configure(Vector3i(64,64,1),4096):
		return {}
	var minds: Array[RefCounted] = []
	var needs: Array[RefCounted] = []
	for i: int in range(STATIONS):
		if not ledger.define("station-"+str(i),"material",STOCK):
			return {}
	for i: int in range(COUNT):
		var id: String = "agent-"+str(i)
		var mind := Learner.new()
		var meter := NeedsModel.new()
		var definitions: Array[Dictionary] = [{"id":"energy","value":0.5,"rate":-0.03125,"low":0.25,"high":0.75}]
		if not ledger.define(id,"material") or not mind.configure(id,SEED_VALUE,4,0.25,0.25) or not meter.configure(definitions):
			return {}
		minds.append(mind)
		needs.append(meter)
	return {"ledger":ledger,"leases":leases,"field":field,"minds":minds,"needs":needs,"tick":0,"stats":{"decisions":0,"granted":0,"conflicts":0,"empty":0,"transfers":0,"expired":0}}

func _step(w: Dictionary) -> bool:
	var tick: int = w["tick"]
	var ledger: RefCounted = w["ledger"]
	var leases: RefCounted = w["leases"]
	var field: RefCounted = w["field"]
	var stats: Dictionary = w["stats"]
	while true:
		var expiry: Dictionary = leases.advance(tick,3)
		if expiry["status"] == "invalid":
			return false
		stats["expired"] += expiry["expired"].size()
		if expiry["status"] == "complete":
			break
	# Fixed staggered cadence reconstructed from stable IDs and world tick.
	# Each individual knows two nearby stations, never the registry or other minds.
	for i: int in range(tick%4,COUNT,4):
		var id: String = "agent-"+str(i)
		var mind: RefCounted = w["minds"][i]
		var meter: RefCounted = w["needs"][i]
		if meter.advance(float(tick))["status"] != "complete":
			return false
		var home: int = (i/4+i%4)%STATIONS
		var options: Array[Dictionary] = [{"id":"station-"+str(home),"legal":true},{"id":"station-"+str((home+1)%STATIONS),"legal":true}]
		var context: String = "urgent" if meter.view()[0]["urgent"] else "normal"
		var q: Dictionary = mind.choose(context,options)
		if q["status"] != "selected":
			return false
		stats["decisions"] += 1
		var requested: Array[String] = [q["action"]]
		var claim: Dictionary = leases.claim(id,requested,2)
		if claim["status"] == "conflict":
			stats["conflicts"] += 1
			if not mind.reward(q["token"],0.0):
				return false
			continue
		if claim["status"] != "granted":
			return false
		stats["granted"] += 1
		var transfer: Dictionary = ledger.transfer(q["action"],id,"material",1)
		if transfer["status"] == "insufficient":
			stats["empty"] += 1
			if not mind.reward(q["token"],0.0):
				return false
			continue
		if transfer["status"] != "committed" or not mind.reward(q["token"],1.0):
			return false
		stats["transfers"] += 1
		var effects: Array[Dictionary] = [{"id":"energy","delta":0.25}]
		if meter.advance(float(tick),effects)["status"] != "complete" or not field.deposit(Vector3i(20+home,32,0),0.125):
			return false
	if not field.begin_step(PackedFloat64Array([0.125,0.125,0.125,0.125,0.0,0.0])):
		return false
	while true:
		var result: Dictionary = field.advance(17)
		if result["status"] == "complete":
			break
		if result["status"] != "pending":
			return false
	w["tick"] = tick+1
	return true

func _save(w: Dictionary) -> Dictionary:
	var minds: Array[Dictionary] = []
	var needs: Array[Dictionary] = []
	for model: RefCounted in w["minds"]:
		minds.append(model.checkpoint())
	for model: RefCounted in w["needs"]:
		needs.append(model.checkpoint())
	return {"ledger":w["ledger"].checkpoint(),"leases":w["leases"].checkpoint(),"field":w["field"].checkpoint(),"minds":minds,"needs":needs,"tick":w["tick"],"stats":w["stats"].duplicate()}

func _restore(saved: Dictionary) -> Dictionary:
	var w: Dictionary = _make()
	if w.is_empty() or not w["ledger"].restore_checkpoint(saved["ledger"]) or not w["leases"].restore_checkpoint(saved["leases"]) or not w["field"].restore_checkpoint(saved["field"]):
		return {}
	for i: int in range(COUNT):
		if not w["minds"][i].restore_checkpoint(saved["minds"][i]) or not w["needs"][i].restore_checkpoint(saved["needs"][i]):
			return {}
	w["tick"] = saved["tick"]
	w["stats"] = saved["stats"].duplicate()
	return w

func _initialize() -> void:
	var a: Dictionary = _make()
	if a.is_empty():
		quit(1)
		return
	for _t: int in range(TICKS/2):
		if not _step(a):
			quit(1)
			return
	var saved: Dictionary = _save(a)
	var b: Dictionary = _restore(bytes_to_var(var_to_bytes(saved)))
	if b.is_empty() or _save(b) != saved:
		push_error("ecology checkpoint restore failed")
		quit(1)
		return
	for _t: int in range(TICKS/2):
		if not _step(a) or not _step(b) or _save(a) != _save(b):
			push_error("ecology continuation diverged")
			quit(1)
			return
	var total: int = 0
	var transferred: int = 0
	for row: Dictionary in a["ledger"].snapshot():
		total += row["balance"]
		if row["owner"].begins_with("agent-"):
			transferred += row["balance"]
	var s: Dictionary = a["stats"]
	if total != STATIONS*STOCK or transferred != s["transfers"] or s["decisions"] != COUNT*TICKS/4 or s["decisions"] != s["granted"]+s["conflicts"] or s["granted"] != s["transfers"]+s["empty"] or s["granted"] != s["expired"]+a["leases"].count() or s["conflicts"] < 1 or s["transfers"] < 1 or absf(a["field"].total()-float(transferred)*0.125) > 0.000000001:
		push_error("ecology conservation or receipt invariant failed")
		quit(1)
		return
	print("DEVTOOLS_LOCAL_ECOLOGY_OK decisions=",s["decisions"]," transfers=",s["transfers"]," conflicts=",s["conflicts"])
	quit(0)
