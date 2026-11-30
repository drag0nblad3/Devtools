extends SceneTree
const Session = preload("res://runtime/action_session.gd")
const Ledger = preload("res://runtime/resource_ledger.gd")
const Recipes = preload("res://runtime/recipe_book.gd")
const Slots = preload("res://runtime/equipment_slots.gd")
const Progress = preload("res://runtime/progression.gd")
const Rewards = preload("res://runtime/reward_pool.gd")

func _models(state: Dictionary = {}) -> Dictionary:
	var ledger := Ledger.new()
	var recipes := Recipes.new()
	var slots := Slots.new()
	var progression := Progress.new()
	var pool := Rewards.new()
	var terms: Array[Dictionary] = [{"id":"transform","inputs":[{"resource":"raw","quantity":2}],"outputs":[{"resource":"processed","quantity":1}]}]
	var slot_defs: Array[Dictionary] = [{"id":"position","all":["compatible"]}]
	var items: Array[Dictionary] = [{"id":"instance","tags":["compatible"]}]
	var nodes: Array[Dictionary] = [{"id":"first","cost":1}]
	var rewards: Array[Dictionary] = [{"id":"small","weight":1},{"id":"large","weight":1}]
	if not recipes.configure(terms) or not slots.configure(slot_defs,items) or not progression.configure(nodes) or not pool.configure(rewards):
		return {}
	if state.is_empty():
		ledger.define("owner","raw",4)
		ledger.define("owner","processed",0,4)
		ledger.define("owner","credit",1)
		ledger.define("owner","reward",0,10)
	elif not ledger.restore_checkpoint(state["ledger"]) or not slots.restore_checkpoint(state["slots"]) or not progression.restore_checkpoint(state["progression"]):
		return {}
	return {"ledger":ledger,"recipes":recipes,"slots":slots,"progression":progression,"pool":pool}

func _state(models: Dictionary) -> Dictionary:
	return {"ledger":models["ledger"].checkpoint(),"slots":models["slots"].checkpoint(),"progression":models["progression"].checkpoint()}

func _invariant(state: Variant) -> bool:
	if not state is Dictionary or not state.has_all(["ledger","slots","progression"]):
		return false
	var m: Dictionary = _models(state)
	if m.is_empty():
		return false
	var l: RefCounted = m["ledger"]
	var raw: int = l.account("owner","raw").get("balance",-1)
	var processed: int = l.account("owner","processed").get("balance",-1)
	var credit: int = l.account("owner","credit").get("balance",-1)
	var reward: int = l.account("owner","reward").get("balance",-1)
	var unlocked: bool = m["progression"].has("first")
	var equipped: bool = m["slots"].view()[0]["item"] == "instance"
	return raw >= 0 and processed >= 0 and raw+processed*2 == 4 and credit == (0 if unlocked else 1) and equipped == unlocked and reward >= 0

func _validate(state: Variant, command: Variant) -> Dictionary:
	if not command is Dictionary or command.get("kind") not in ["complete","abort"]:
		return {"legal":false}
	var m: Dictionary = _models(state)
	return {"legal":not m.is_empty() and m["progression"].inspect("first")["status"] == "ready" and m["recipes"].plan(m["ledger"],"owner","transform")["status"] == "ready"}

func _apply(state: Variant, command: Variant, rng: RefCounted) -> Dictionary:
	var m: Dictionary = _models(state)
	var l: RefCounted = m["ledger"]
	if m["recipes"].execute(l,"owner","transform")["status"] != "committed":
		return {}
	var unlock: Dictionary = m["progression"].unlock("first")
	var payment: Array[Dictionary] = [{"owner":"owner","resource":"credit","delta":-unlock["cost"]}]
	if unlock["status"] != "unlocked" or l.transact(payment,-1,true)["status"] != "committed":
		return {}
	var changes: Array[Dictionary] = [{"slot":"position","item":"instance"}]
	if m["slots"].commit(changes)["status"] != "committed":
		return {}
	var result: Dictionary = m["pool"].draw(rng.integer,1)
	if result["status"] != "complete":
		return {}
	var quantity: int = 1 if result["selected"][0] == "small" else 2
	var grant: Array[Dictionary] = [{"owner":"owner","resource":"reward","delta":quantity}]
	if l.transact(grant,-1,true)["status"] != "committed" or command["kind"] == "abort":
		return {}
	return {"state":_state(m),"revealed":true,"reversible":false,"events":[{"kind":"complete","reward":quantity}]}

func _initialize() -> void:
	var adapter: Dictionary = {"id":"content-fixture","version":1,"validate":_validate,"apply":_apply,"invariant":_invariant}
	var a := Session.new()
	var b := Session.new()
	var initial: Dictionary = _state(_models())
	if not a.configure(adapter,initial,77) or not b.configure(adapter,initial,77):
		quit(1)
		return
	var before: Dictionary = a.checkpoint()
	if a.commit({"kind":"abort"})["status"] != "failed" or a.checkpoint() != before:
		push_error("failed multi-component action published candidate state")
		quit(1)
		return
	var receipt: Dictionary = a.commit({"kind":"complete"})
	if receipt["status"] != "committed" or receipt["random_calls"] != 1 or receipt != b.commit({"kind":"complete"}) or a.checkpoint() != b.checkpoint() or a.undo()["status"] != "unavailable" or a.commit({"kind":"complete"})["status"] != "illegal":
		push_error("multi-component transaction replay mismatch")
		quit(1)
		return
	print("DEVTOOLS_CONTENT_TRANSACTION_OK rollback=verified rng=verified")
	quit(0)
