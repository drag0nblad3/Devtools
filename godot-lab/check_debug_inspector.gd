extends SceneTree
const Inspector = preload("res://runtime/debug_inspector.gd")
var _state: Dictionary = {"count":3,"observed":["a"]}
var _calls: int = 0
func _provider(id: String) -> Variant:
	_calls += 1
	match id:
		"agent": return _state
		"oversize": return {"value":"x".repeat(10000)}
		"invalid": return {"object":self}
	return null

func _initialize() -> void:
	var i := Inspector.new(512)
	if i.inspect("agent","agent")["status"] != "disabled" or _calls != 0:
		quit(1)
		return
	if not OS.is_debug_build():
		if i.enable(true) or i.register("agent",_provider) or i.inspect("agent","agent")["status"] != "disabled":
			quit(1)
			return
	else:
		if not i.register("agent",_provider) or i.register("agent",_provider) or not i.enable(true):
			quit(1)
			return
		var first: Dictionary = i.inspect("agent","agent")
		if first["status"] != "complete" or first["serial"] != 1:
			quit(1)
			return
		first["data"]["observed"].append("b")
		if _state["observed"] != ["a"] or i.inspect("agent","oversize")["status"] != "oversize" or i.inspect("agent","invalid")["status"] != "invalid_data" or i.inspect("agent","missing")["status"] != "missing" or not i.enable(false) or i.inspect("agent","agent")["status"] != "disabled":
			quit(1)
			return
	print("DEVTOOLS_DEBUG_INSPECTOR_OK")
	quit(0)
