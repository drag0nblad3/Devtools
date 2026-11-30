extends SceneTree
const Effects = preload("res://runtime/effect_set.gd")

func _initialize() -> void:
	var defs: Array[Dictionary] = [{"id":"bonus","policy":"stack","max_stacks":2,"modifiers":[{"stat":"value","op":"add","value":2}],"triggers":[{"event":"pulse","action":"notify"}]},{"id":"scale","policy":"refresh","priority":2,"modifiers":[{"stat":"value","op":"multiply","value":2}]},{"id":"limit","policy":"replace","priority":3,"modifiers":[{"stat":"value","op":"min","value":20}]},{"id":"lock","policy":"reject"}]
	var a := Effects.new()
	var b := Effects.new()
	if not a.configure(defs) or not b.configure(defs):
		quit(1)
		return
	a.apply("scale",3)
	a.apply("bonus",2)
	a.apply("bonus",4)
	if a.apply("bonus")["status"] != "stack_limit" or a.evaluate("value",10)["value"] != 28.0 or a.triggers("pulse").size() != 2:
		quit(1)
		return
	a.apply("limit")
	if a.evaluate("value",10)["value"] != 20.0 or a.apply("limit")["removed"].size() != 1:
		quit(1)
		return
	a.apply("lock")
	if a.apply("lock")["status"] != "duplicate" or a.advance(2)["expired"].size() != 1 or a.apply("scale",5)["status"] != "refreshed":
		quit(1)
		return
	var saved: Dictionary = a.checkpoint()
	if not b.restore_checkpoint(bytes_to_var(var_to_bytes(saved))) or b.checkpoint() != saved:
		quit(1)
		return
	var bad: Dictionary = saved.duplicate(true)
	bad["effects"][0]["expires"] = 0
	if b.restore_checkpoint(bad) or b.checkpoint() != saved:
		quit(1)
		return
	if a.advance(4) != b.advance(4) or a.evaluate("value",5) != b.evaluate("value",5) or a.evaluate("value",5)["value"] != 10.0 or a.advance(7) != b.advance(7) or a.evaluate("value",5)["value"] != 5.0:
		quit(1)
		return
	print("DEVTOOLS_EFFECT_SET_OK")
	quit(0)
