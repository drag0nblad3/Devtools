extends SceneTree
const Slot = preload("res://runtime/slot_drop_control.gd")
var received: Array = []

func _initialize() -> void:
	call_deferred("_run")

func _receive(source: String, target: String, item: String, revision: int) -> void:
	received.append([source, target, item, revision])

func _run() -> void:
	var slot := Slot.new()
	root.add_child(slot)
	slot.drop_requested.connect(_receive)
	if not slot.configure("target", "", "", PackedStringArray(["card"]), 2):
		quit(1)
		return
	var good := {"source":"source","item":"card1","kind":"card","revision":2}
	var stale := good.duplicate()
	stale["revision"] = 1
	slot._drop_data(Vector2.ZERO, stale)
	slot._drop_data(Vector2.ZERO, good)
	if received != [["source","target","card1",2]] or not slot.item_id.is_empty():
		push_error("Slot proposal or authoritative ownership failed")
		quit(1)
		return
	print("DEVTOOLS_SLOT_DROP_OK")
	quit(0)
