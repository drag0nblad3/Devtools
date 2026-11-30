extends SceneTree
const NeedsModel = preload("res://runtime/needs.gd")

func _initialize() -> void:
	var a := NeedsModel.new()
	var b := NeedsModel.new()
	var definitions: Array[Dictionary] = [{"id":"energy","value":1.0,"rate":-0.125,"low":0.25,"high":0.75},{"id":"rest","rate":-0.0625}]
	if not a.configure(definitions):
		quit(1)
		return
	var r: Dictionary = a.advance(6.0)
	if r["events"] != [{"id":"energy","urgent":true,"time":6.0}] or a.view()[0]["value"] != 0.25:
		quit(1)
		return
	var effects: Array[Dictionary] = [{"id":"energy","delta":0.25}]
	if not a.advance(6.0,effects)["events"].is_empty():
		quit(1)
		return
	var saved: Dictionary = a.checkpoint()
	if not b.restore_checkpoint(bytes_to_var(var_to_bytes(saved))) or b.checkpoint() != saved:
		quit(1)
		return
	effects = [{"id":"energy","delta":0.5}]
	for model: RefCounted in [a,b]:
		r = model.advance(7.0,effects)
		if r["events"] != [{"id":"energy","urgent":false,"time":7.0}] or model.view()[0]["value"] != 0.875:
			quit(1)
			return
	if a.checkpoint() != b.checkpoint():
		quit(1)
		return
	var before: Dictionary = a.checkpoint()
	effects = [{"id":"energy","delta":0.1},{"id":"missing","delta":0.2}]
	if a.advance(8.0,effects)["status"] != "invalid" or a.checkpoint() != before or a.advance(6.0)["status"] != "invalid":
		quit(1)
		return
	var bad: Dictionary = a.checkpoint()
	bad["meters"][0]["urgent"] = true
	if a.restore_checkpoint(bad) or a.checkpoint() != before:
		quit(1)
		return
	print("DEVTOOLS_NEEDS_OK")
	quit(0)
