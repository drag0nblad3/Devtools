extends VBoxContainer
## View-only adapter. Consumer supplies authorized rows and owns collapse state.
signal section_requested(row_id: String)
var _revision: int = -1
var _controls: Dictionary = {}

func set_rows(rows: Array, revision: int) -> bool:
	if revision < _revision or revision < 0 or rows.size() > 4096:
		return false
	var seen: Dictionary = {}
	for row: Variant in rows:
		if not row is Dictionary or not row.get("id") is String or String(row["id"]).is_empty() or seen.has(row["id"]) or not row.get("label") is String:
			return false
		if row.get("kind") == "section":
			if not row.get("expanded") is bool:
				return false
		elif row.get("kind") == "field":
			if not row.get("missing") is bool or not row.has("value"):
				return false
		else:
			return false
		seen[row["id"]] = true
	for key: Variant in _controls.keys():
		if not seen.has(key):
			var old: Control = _controls[key]
			remove_child(old)
			old.queue_free()
			_controls.erase(key)
	for i: int in rows.size():
		var row: Dictionary = rows[i]
		var key: String = row["id"]
		var section: bool = row["kind"] == "section"
		var widget: Control = _controls.get(key)
		if widget != null and ((widget is Button) != section):
			remove_child(widget)
			widget.queue_free()
			widget = null
		if widget == null:
			if section:
				var button := Button.new()
				button.pressed.connect(_request.bind(key))
				widget = button
			else:
				widget = Label.new()
			add_child(widget)
			_controls[key] = widget
		if section:
			var button := widget as Button
			button.text = ("- " if row["expanded"] else "+ ") + String(row["label"])
		else:
			var label := widget as Label
			label.text = String(row["label"]) + ": " + ("--" if row["missing"] else str(row["value"]))
		move_child(widget, i)
	_revision = revision
	return true

func _request(row_id: String) -> void:
	section_requested.emit(row_id)
