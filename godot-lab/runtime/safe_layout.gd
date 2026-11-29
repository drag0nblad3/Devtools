extends RefCounted
## Apply explicit insets in logical UI coordinates (left, top, right, bottom).
## The caller maps device safe-area pixels to the actual content coordinate space.

static func safe_rect(size: Vector2, insets: Vector4) -> Rect2:
	if not size.is_finite() or not insets.is_finite() or size.x <= 0.0 or size.y <= 0.0 or minf(minf(insets.x, insets.y), minf(insets.z, insets.w)) < 0.0:
		return Rect2()
	var remaining := size - Vector2(insets.x + insets.z, insets.y + insets.w)
	if remaining.x <= 0.0 or remaining.y <= 0.0:
		return Rect2()
	return Rect2(Vector2(insets.x, insets.y), remaining)


static func apply(content: Control, insets: Vector4) -> bool:
	if content == null or not content.get_parent() is Control:
		return false
	var parent := content.get_parent() as Control
	if not safe_rect(parent.size, insets).has_area():
		return false
	content.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	content.offset_left = insets.x
	content.offset_top = insets.y
	content.offset_right = -insets.z
	content.offset_bottom = -insets.w
	return true
