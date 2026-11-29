extends RefCounted
const Safe = preload("res://runtime/safe_layout.gd")

static func profiles() -> Array:
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://ui_profiles.json"))
	return data["profiles"] if data is Dictionary else []


static func v2(v: Array) -> Vector2:
	return Vector2(float(v[0]), float(v[1]))


static func v4(v: Array) -> Vector4:
	return Vector4(float(v[0]), float(v[1]), float(v[2]), float(v[3]))


static func _button(text_value: String) -> Button:
	var b := Button.new()
	b.text = text_value
	b.custom_minimum_size = Vector2(64, 48)
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return b


static func _panel(color: Color) -> PanelContainer:
	var panel := PanelContainer.new()
	var style := StyleBoxFlat.new()
	style.bg_color = color
	style.corner_radius_top_left = 8
	style.corner_radius_top_right = 8
	style.corner_radius_bottom_left = 8
	style.corner_radius_bottom_right = 8
	panel.add_theme_stylebox_override("panel", style)
	return panel


static func build(profile: Dictionary) -> Control:
	var root := Control.new()
	root.name = "ResponsiveFixture"
	root.size = v2(profile["size"])
	var background := ColorRect.new()
	background.color = Color("#141d25")
	root.add_child(background)
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	background.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var safe := Control.new()
	root.add_child(safe)
	if not Safe.apply(safe, v4(profile["insets"])):
		root.free()
		return null
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 10)
	safe.add_child(column)
	column.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var top := HBoxContainer.new()
	top.add_theme_constant_override("separation", 8)
	column.add_child(top)
	for title: String in ["Menu", "Overview", "Settings"]:
		top.add_child(_button(title))
	var main := _panel(Color("#253846"))
	main.size_flags_vertical = Control.SIZE_EXPAND_FILL
	column.add_child(main)
	var label := Label.new()
	label.text = "Responsive UI fixture\n\nContent region"
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	main.add_child(label)
	var bottom := HBoxContainer.new()
	bottom.add_theme_constant_override("separation", 8)
	column.add_child(bottom)
	for title: String in ["Back", "Inspect", "Continue"]:
		bottom.add_child(_button(title))
	return root
