extends VBoxContainer
## Debug-only explicit field view. Emits edits for an external authoritative
## validator; never mutates the inspected entity or executes arbitrary code.
signal edit_requested(field: String, value: Variant, revision: int)
var _revision: int = 0
var _generation: int = 0
var _fields: Dictionary = {}

func configure(fields: Array[Dictionary], revision: int) -> bool:
	if not OS.is_debug_build() or revision < _revision or fields.size() > 256:
		return false
	var validated: Dictionary = {}
	for field: Dictionary in fields:
		if not field.get("id") is String or not field.get("type") is String:
			return false
		var id: String = field["id"]
		var kind: String = str(field.get("type", ""))
		var value: Variant = field.get("value")
		if id.is_empty() or validated.has(id) or not field.get("editable") is bool:
			return false
		if kind == "number":
			if not (value is float or value is int) or not is_finite(float(value)):
				return false
			var low_value: Variant = field.get("min", -1000000.0)
			var high_value: Variant = field.get("max", 1000000.0)
			if not (low_value is float or low_value is int) or not (high_value is float or high_value is int):
				return false
			var low: float = float(low_value)
			var high: float = float(high_value)
			if not is_finite(low) or not is_finite(high) or low > high or float(value) < low or float(value) > high:
				return false
		elif kind == "boolean":
			if not value is bool:
				return false
		elif kind == "string":
			if not value is String or str(value).length() > 4096:
				return false
		else:
			return false
		validated[id] = field.duplicate(true)
	for child: Node in get_children():
		remove_child(child)
		child.queue_free()
	_fields = validated
	_revision = revision
	_generation += 1
	for id: String in _fields:
		var field: Dictionary = _fields[id]
		var row := HBoxContainer.new()
		add_child(row)
		var label := Label.new()
		label.text = str(field.get("label", id))
		label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(label)
		var editable: bool = field["editable"]
		match field["type"]:
			"number":
				var spin := SpinBox.new()
				spin.min_value = float(field.get("min", -1000000.0))
				spin.max_value = float(field.get("max", 1000000.0))
				spin.step = 0.01
				spin.value = float(field["value"])
				spin.editable = editable
				row.add_child(spin)
				spin.value_changed.connect(_propose_from_view.bind(id, _generation))
			"boolean":
				var check := CheckBox.new()
				check.button_pressed = field["value"]
				check.disabled = not editable
				row.add_child(check)
				check.toggled.connect(_propose_from_view.bind(id, _generation))
			"string":
				var line := LineEdit.new()
				line.text = field["value"]
				line.max_length = 4096
				line.editable = editable
				line.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				row.add_child(line)
				line.text_submitted.connect(_propose_from_view.bind(id, _generation))
	return true

func _propose_from_view(value: Variant, field: String, generation: int) -> void:
	if generation == _generation:
		_propose(value, field)

func _propose(value: Variant, field: String) -> void:
	if not OS.is_debug_build() or not _fields.has(field) or not _fields[field]["editable"]:
		return
	var spec: Dictionary = _fields[field]
	match spec["type"]:
		"number":
			if not (value is float or value is int) or not is_finite(float(value)) or float(value) < float(spec.get("min", -1000000.0)) or float(value) > float(spec.get("max", 1000000.0)):
				return
		"boolean":
			if not value is bool:
				return
		"string":
			if not value is String or str(value).length() > 4096:
				return
	edit_requested.emit(field, value, _revision)
