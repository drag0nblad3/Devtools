extends SceneTree
const ListView = preload("res://runtime/virtual_list_view.gd")

func _initialize() -> void:
	call_deferred("_run")

func _row(data: Dictionary, index: int) -> Control:
	var button := Button.new()
	button.text = str(data["id"])
	button.set_meta("row_index", index)
	return button

func _run() -> void:
	var list: Control = ListView.new()
	root.add_child(list)
	list.size = Vector2(240, 100)
	var rows: Array[Dictionary] = []
	for i: int in range(1000):
		rows.append({"id": "row_" + str(i), "height": 20.0})
	if not list.configure(rows, _row, 0.0):
		push_error("Virtual list configuration failed")
		quit(1)
		return
	await process_frame
	if list.mounted_count() != 5 or list.content_height() != 20000.0:
		push_error("Virtual list opening viewport failed")
		quit(1)
		return
	list.set_scroll(10000.0)
	await process_frame
	var indices: Array[int] = []
	for child: Node in list.get_children():
		indices.append(int(child.get_meta("row_index")))
	indices.sort()
	if indices != [500, 501, 502, 503, 504] or list.mounted_count() != 5:
		push_error("Virtual list scroll failed: " + str(indices))
		quit(1)
		return
	list.set_scroll(30000.0)
	await process_frame
	if list.mounted_count() != 5:
		push_error("Virtual list clamping failed")
		quit(1)
		return
	print("DEVTOOLS_VIRTUAL_LIST_OK")
	quit(0)
