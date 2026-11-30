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
	print("DEVTOOLS_PROPERTY_INSPECTOR_OK")
	quit(0)
