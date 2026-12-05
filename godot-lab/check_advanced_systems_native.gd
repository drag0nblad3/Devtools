extends SceneTree
const Sheet = preload("res://runtime/advanced_sheet_view.gd")
const Socket = preload("res://runtime/advanced_socket_view.gd")
const Impostor = preload("res://runtime/advanced_impostor_selector.gd")
var requested: String = ""

func _initialize() -> void:
	call_deferred("_run")

func _run() -> void:
	var sheet := Sheet.new()
	root.add_child(sheet)
	var rows: Array = [{"id":"stats","kind":"section","label":"Stats","expanded":true},{"id":"hp","kind":"field","label":"Health","value":8,"missing":false}]
	if not sheet.set_rows(rows,1) or sheet.get_child_count() != 2:
		_fail("sheet initial"); return
	var section := sheet.get_child(0) as Button
	sheet.section_requested.connect(func(key: String) -> void: requested = key)
	section.pressed.emit()
	if requested != "stats":
		_fail("sheet signal"); return
	rows[0]["expanded"] = false
	rows.pop_back()
	if not sheet.set_rows(rows,2) or sheet.get_child_count() != 1 or sheet.get_child(0) != section or sheet.set_rows(rows,1):
		_fail("sheet reconciliation"); return
	var model := Node3D.new()
	root.add_child(model)
	var part := Node3D.new()
	model.add_child(part)
	var placement: Array = [{"id":"tool","position":[3,2,1],"rotation":[0,0,0,1],"scale":2.0}]
	if not Socket.apply_placements(model,placement,{"tool":part}) or not part.position.is_equal_approx(Vector3(3,2,1)) or not part.scale.is_equal_approx(Vector3.ONE*2.0):
		_fail("socket apply"); return
	placement.append({"id":"missing","position":[0,0,0],"rotation":[0,0,0,1],"scale":1.0})
	if Socket.apply_placements(model,placement,{"tool":part}) or not part.position.is_equal_approx(Vector3(3,2,1)):
		_fail("socket atomic validation"); return
	var views: Array = [{"id":"x","direction":Vector3.RIGHT},{"id":"z","direction":Vector3.BACK}]
	var held: Dictionary = Impostor.choose(Vector3(1,0,1.1),views,"x",0.2)
	var switched: Dictionary = Impostor.choose(Vector3.BACK,views,"x",0.2)
	if held.get("id") != "x" or switched.get("id") != "z":
		_fail("impostor hysteresis"); return
	model.free()
	sheet.free()
	await process_frame
	print("DEVTOOLS_ADVANCED_NATIVE_OK sheet=verified socket=verified impostor=verified")
	quit(0)

func _fail(message: String) -> void:
	push_error(message)
	quit(1)
