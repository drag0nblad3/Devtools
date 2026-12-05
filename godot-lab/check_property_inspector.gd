extends SceneTree
const View = preload("res://runtime/property_inspector_view.gd")
var received: Array = []
func _initialize() -> void:
	call_deferred("_run")
func _receive(field: String, value: Variant, revision: int) -> void:
	received.append([field, value, revision])
func _run() -> void:
	var view := View.new()
	root.add_child(view)
	view.edit_requested.connect(_receive)
	var fields: Array[Dictionary] = [{"id":"hp","type":"number","value":5,"min":0,"max":10,"editable":true},{"id":"locked","type":"boolean","value":true,"editable":false}]
	if not view.configure(fields, 7):
		push_error("Inspector configure failed")
		quit(1)
		return
	view._propose(20, "hp")
	view._propose(false, "locked")
	view._propose(8, "hp")
	if received != [["hp", 8, 7]] or view.get_child_count() != 2:
		push_error("Inspector proposal validation failed")
		quit(1)
		return
	var old_spin := view.get_child(0).get_child(1) as SpinBox
	if not view.configure(fields, 8) or view.configure(fields, 7):
		push_error("Inspector refresh revision failed")
		quit(1)
		return
	old_spin.value_changed.emit(3.0)
	var new_spin := view.get_child(0).get_child(1) as SpinBox
	new_spin.value_changed.emit(6.0)
	if received.size() != 2 or received[1] != ["hp", 6.0, 8]:
		push_error("Stale inspector callback escaped refresh")
		quit(1)
		return
	print("DEVTOOLS_PROPERTY_INSPECTOR_OK")
	quit(0)
