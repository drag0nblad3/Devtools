extends SceneTree
const Session = preload("res://runtime/action_session.gd")
var _retained: RefCounted

func _invariant(state: Variant) -> bool:
	return state is Dictionary and state.get("value") is int and state["value"] >= 0

func _validate(state: Variant, command: Variant) -> Dictionary:
	return {"legal":command is Dictionary and command.get("kind") in ["move","draw","reveal","bad"] and state["value"] > 0}

func _apply(state: Variant, command: Variant, rng: RefCounted) -> Dictionary:
	_retained = rng
	if command["kind"] == "move":
		state["value"] -= 1
	elif command["kind"] == "draw":
		state["value"] += rng.integer(6)
	elif command["kind"] == "bad":
		rng.integer(6)
		state["value"] = -1
	return {"state":state,"revealed":command["kind"] == "reveal","reversible":true,"events":[{"kind":command["kind"]}]}

func _initialize() -> void:
	var a := Session.new()
	var b := Session.new()
	var adapter: Dictionary = {"id":"fixture","version":1,"validate":_validate,"apply":_apply,"invariant":_invariant}
	if not a.configure(adapter,{"value":5},73) or not b.configure(adapter,{"value":5},73):
		quit(1)
		return
	var before: Dictionary = a.checkpoint()
	var preview: Dictionary = a.preview({"kind":"move"})
	if a.checkpoint() != before or a.commit({"kind":"draw"},-1,preview)["status"] != "preview_mismatch" or a.commit({"kind":"move"},-1,preview)["status"] != "committed" or a.commit({"kind":"move"},-1,preview)["status"] != "stale" or a.undo()["status"] != "undone" or a.view()["value"] != 5:
		quit(1)
		return
	before = a.checkpoint()
	if a.commit({"kind":"bad"})["status"] != "failed" or a.checkpoint() != before or not b.restore_checkpoint(bytes_to_var(var_to_bytes(before))):
		quit(1)
		return
	if a.commit({"kind":"draw"}) != b.commit({"kind":"draw"}) or a.checkpoint() != b.checkpoint() or a.undo()["status"] != "unavailable":
		quit(1)
		return
	before = a.checkpoint()
	if _retained.integer(6) != -1 or a.checkpoint() != before or a.commit({"kind":"unknown"})["status"] != "illegal":
		quit(1)
		return
	if a.commit({"kind":"move"})["status"] != "committed" or a.commit({"kind":"reveal"})["status"] != "committed" or a.undo()["status"] != "unavailable":
		quit(1)
		return
	print("DEVTOOLS_ACTION_SESSION_OK")
	quit(0)
