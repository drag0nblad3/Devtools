extends SceneTree
const Safe = preload("res://runtime/safe_layout.gd")
const Audit = preload("res://runtime/ui_audit.gd")
const Fixture = preload("res://ui_fixture.gd")

func _initialize() -> void:
	call_deferred("_run")


func _target(parent: Control, title: String, rect: Rect2, group: String) -> Control:
	var node := Control.new()
	node.name = title
	parent.add_child(node)
	node.position = rect.position
	node.size = rect.size
	node.set_meta("devtools_target", true)
	node.set_meta("devtools_group", group)
	return node


func _run() -> void:
	var profiles: Array = Fixture.profiles()
	if profiles.size() != 4 or Safe.safe_rect(Vector2(100, 100), Vector4(60, 0, 60, 0)).has_area():
		push_error("Invalid fixture or inset handling")
		quit(1)
		return
	for profile: Dictionary in profiles:
		var ui: Control = Fixture.build(profile)
		if ui == null:
			quit(1)
			return
		root.add_child(ui)
		await process_frame
		await process_frame
		var report: Dictionary = Audit.scan(ui, Safe.safe_rect(Fixture.v2(profile["size"]), Fixture.v4(profile["insets"])), Fixture.v2(profile["minTarget"]))
		print("DEVTOOLS_UI ", profile["id"], " ", JSON.stringify(report))
		ui.free()
		if not report["ok"] or report["targets"].size() != 6:
			push_error("Responsive UI audit failed")
			quit(1)
			return
	var bad := Control.new()
	bad.size = Vector2(400, 300)
	root.add_child(bad)
	_target(bad, "Tiny", Rect2(20, 20, 16, 16), "tiny")
	_target(bad, "Outside", Rect2(-10, 60, 60, 60), "outside")
	_target(bad, "OverlapA", Rect2(100, 60, 60, 60), "same")
	_target(bad, "OverlapB", Rect2(130, 60, 60, 60), "same")
	_target(bad, "OtherGroup", Rect2(130, 60, 60, 60), "modal")
	var clipper := Control.new()
	bad.add_child(clipper)
	clipper.position = Vector2(230, 100)
	clipper.size = Vector2(40, 40)
	clipper.clip_contents = true
	_target(clipper, "Clipped", Rect2(0, 0, 60, 60), "clip")
	var hidden: Control = _target(bad, "Hidden", Rect2(-100, -100, 1, 1), "hidden")
	hidden.hide()
	var failure: Dictionary = Audit.scan(bad, Rect2(0, 0, 400, 300))
	var counts: Dictionary = {}
	for issue: Dictionary in failure["issues"]:
		var code: String = issue["code"]
		counts[code] = int(counts.get(code, 0)) + 1
	bad.free()
	if failure["ok"] or failure["targets"].size() != 6 or counts != {"small_target": 1, "outside_safe_area": 1, "overlap": 1, "clipped_target": 1}:
		push_error("UI audit failed to detect known defects " + JSON.stringify(counts))
		quit(1)
		return
	print("DEVTOOLS_UI_OK")
	quit(0)
