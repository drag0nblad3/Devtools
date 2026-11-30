extends SceneTree
const Slots = preload("res://runtime/equipment_slots.gd")
func _initialize() -> void:
	var a := Slots.new()
	var b := Slots.new()
	var slots: Array[Dictionary] = [{"id":"a","all":["fit"]},{"id":"b","any":["fit","other"],"none":["blocked"]}]
	var items: Array[Dictionary] = [{"id":"x","tags":["fit"]},{"id":"y","tags":["fit"]},{"id":"z","tags":["fit","blocked"]}]
	if not a.configure(slots,items) or not b.configure(slots,items):
		quit(1)
		return
	var initial: Array[Dictionary] = [{"slot":"a","item":"x"},{"slot":"b","item":"y"}]
	var duplicate: Array[Dictionary] = [{"slot":"b","item":"x"}]
	var invalid: Array[Dictionary] = [{"slot":"b","item":"z"}]
	var swap: Array[Dictionary] = [{"slot":"a","item":"y"},{"slot":"b","item":"x"}]
	a.commit(initial)
	var before: Dictionary = a.checkpoint()
	if a.commit(duplicate)["status"] != "duplicate_item" or a.commit(invalid)["status"] != "invalid" or a.checkpoint() != before or a.commit(swap,0)["status"] != "stale" or a.commit(swap)["status"] != "committed" or not b.restore_checkpoint(a.checkpoint()) or b.view() != a.view():
		quit(1)
		return
	print("DEVTOOLS_EQUIPMENT_SLOTS_OK")
	quit(0)
