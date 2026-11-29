extends SceneTree
const Safe = preload("res://runtime/safe_layout.gd")
const Audit = preload("res://runtime/ui_audit.gd")
const Fixture = preload("res://ui_fixture.gd")

func _initialize() -> void:
	call_deferred("_run")


func _run() -> void:
	var output := ProjectSettings.globalize_path("res://shots")
	DirAccess.make_dir_recursive_absolute(output)
	var count: int = 0
	for profile: Dictionary in Fixture.profiles():
		var viewport := SubViewport.new()
		viewport.size = Vector2i(Fixture.v2(profile["size"]))
		viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
		root.add_child(viewport)
		var ui: Control = Fixture.build(profile)
		if ui == null:
			quit(1)
			return
		viewport.add_child(ui)
		for i: int in range(4):
			await process_frame
			await RenderingServer.frame_post_draw
		var report: Dictionary = Audit.scan(ui, Safe.safe_rect(Fixture.v2(profile["size"]), Fixture.v4(profile["insets"])), Fixture.v2(profile["minTarget"]))
		var image := viewport.get_texture().get_image()
		var path: String = output.path_join("ui_" + str(profile["id"]))
		if not report["ok"] or image == null or image.is_empty() or image.get_size() != viewport.size or image.save_png(path + ".png") != OK:
			push_error("UI capture failed")
			quit(1)
			return
		var file := FileAccess.open(path + ".json", FileAccess.WRITE)
		if file == null:
			quit(1)
			return
		file.store_string(JSON.stringify(report, "  "))
		file.close()
		viewport.free()
		count += 1
	print("DEVTOOLS_UI_GALLERY_OK ", count)
	quit(0 if count == 4 else 1)
