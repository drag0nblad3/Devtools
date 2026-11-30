extends SceneTree
const Session = preload("res://runtime/action_session.gd")
const Manifest = preload("res://runtime/save_manifest.gd")
const Files = preload("res://runtime/save_file.gd")
const Effects = preload("res://runtime/effect_set.gd")

func _definitions() -> Array[Dictionary]:
	return [{"id":"temporary","policy":"refresh","modifiers":[{"stat":"rate","op":"multiply","value":2.0}]}]

func _model(packet: Dictionary) -> RefCounted:
	var effect := Effects.new()
	if not effect.configure(_definitions()) or not effect.restore_checkpoint(packet):
		return null
	return effect

func _invariant(state: Variant) -> bool:
	return state is Dictionary and state.get("amount") is int and state["amount"] >= 0 and state.get("tick") is int and state["tick"] >= 0 and state.get("effects") is Dictionary and _model(state["effects"]) != null and state["effects"]["time"] == state["tick"]

func _validate(_state: Variant, command: Variant) -> Dictionary:
	return {"legal":command is Dictionary and command.get("kind") in ["advance","grant","sample"]}

func _apply(state: Variant, command: Variant, rng: RefCounted) -> Dictionary:
	var effect: RefCounted = _model(state["effects"])
	var kind: String = command["kind"]
	var revealed: bool = false
	match kind:
		"grant": effect.apply("temporary",2)
		"advance":
			state["tick"] += 1
			effect.advance(state["tick"])
			state["amount"] += int(effect.evaluate("rate",1.0)["value"])
		"sample":
			state["amount"] += rng.integer(6)
			revealed = true
	state["effects"] = effect.checkpoint()
	return {"state":state,"revealed":revealed,"reversible":true,"events":[{"kind":kind,"tick":state["tick"]}]}

func _new_session() -> RefCounted:
	var effect := Effects.new()
	effect.configure(_definitions())
	var session := Session.new()
	var adapter: Dictionary = {"id":"foundation-fixture","version":1,"validate":_validate,"apply":_apply,"invariant":_invariant}
	if not session.configure(adapter,{"amount":0,"tick":0,"effects":effect.checkpoint()},123):
		return null
	return session

func _valid_component(packet: Variant) -> bool:
	if not packet is Dictionary:
		return false
	var session: RefCounted = _new_session()
	return session != null and session.restore_checkpoint(packet)

func _initialize() -> void:
	var a: RefCounted = _new_session()
	var b: RefCounted = _new_session()
	var manifest := Manifest.new()
	var definitions: Array[Dictionary] = [{"id":"session","version":1,"validate":_valid_component}]
	if a == null or b == null or not manifest.configure("foundation-fixture",definitions):
		push_error("foundation fixture configure failed")
		quit(1)
		return
	if a.commit({"kind":"grant"})["status"] != "committed" or a.commit({"kind":"advance"})["status"] != "committed" or a.view()["amount"] != 2:
		push_error("foundation fixture initial actions failed")
		quit(1)
		return
	var path: String = "user://foundation-fixture-"+str(OS.get_process_id())+"-"+str(Time.get_ticks_usec())+".bin"
	var saved: Dictionary = manifest.capture({"session":a.checkpoint()},1)
	var ok: bool = Files.store_slot(path,manifest,saved)["status"] == "stored"
	var loaded: Dictionary = Files.load_slot(path,manifest)
	ok = ok and loaded["status"] == "loaded" and b.restore_checkpoint(loaded["components"]["session"]) and a.checkpoint() == b.checkpoint()
	if ok:
		for kind: String in ["advance","sample","grant","advance","advance","sample"]:
			var command: Dictionary = {"kind":kind}
			if a.commit(command) != b.commit(command) or a.checkpoint() != b.checkpoint():
				push_error("foundation fixture restored continuation diverged at "+kind)
				ok = false
				break
	ok = ok and a.undo()["status"] == "unavailable" and a.view()["effects"]["effects"].is_empty()
	for suffix: String in ["",".bak",".tmp",".bak.tmp"]:
		if FileAccess.file_exists(path+suffix):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))
	if not ok:
		push_error("gameplay foundation integration failed")
		quit(1)
		return
	print("DEVTOOLS_GAMEPLAY_FOUNDATIONS_OK checkpoint=verified effects=verified")
	quit(0)
