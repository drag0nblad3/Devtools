extends RefCounted
## Screen-space placement; caller provides measured size and safe viewport.
static func _area(a: Rect2, b: Rect2) -> float:
	var r := a.intersection(b)
	return r.size.x * r.size.y if r.has_area() else 0.0

static func place(viewport: Rect2, anchor: Rect2, requested: Vector2, obstacles: Array[Rect2] = [], gap: float = 8.0, preferred: Array[String] = ["bottom", "top", "right", "left"]) -> Dictionary:
	if not viewport.position.is_finite() or not viewport.size.is_finite() or not viewport.has_area() or not anchor.position.is_finite() or not anchor.size.is_finite() or anchor.size.x < 0 or anchor.size.y < 0 or not requested.is_finite() or requested.x < 0 or requested.y < 0 or not is_finite(gap) or gap < 0 or obstacles.size() > 10000 or preferred.is_empty() or preferred.size() > 4:
		return {"status":"invalid"}
	for obstacle: Rect2 in obstacles:
		if not obstacle.position.is_finite() or not obstacle.size.is_finite() or obstacle.size.x < 0 or obstacle.size.y < 0:
			return {"status":"invalid"}
	var extent := requested.min(viewport.size)
	var best: Dictionary = {}
	var seen: Dictionary = {}
	for side: String in preferred:
		if seen.has(side) or side not in ["bottom","top","right","left"]:
			return {"status":"invalid"}
		seen[side] = true
		var p := anchor.get_center() - extent * 0.5
		match side:
			"bottom": p.y = anchor.end.y + gap
			"top": p.y = anchor.position.y - gap - extent.y
			"right": p.x = anchor.end.x + gap
			"left": p.x = anchor.position.x - gap - extent.x
		var clamped := p.clamp(viewport.position, viewport.end - extent)
		var box := Rect2(clamped, extent)
		var covered := _area(box,anchor)
		var occlusion: float = 0.0
		for obstacle: Rect2 in obstacles:
			occlusion += _area(box,obstacle)
		var shift := absf(clamped.x-p.x)+absf(clamped.y-p.y)
		if best.is_empty() or covered < float(best["covered"]) or (covered == float(best["covered"]) and (occlusion < float(best["occlusion"]) or (occlusion == float(best["occlusion"]) and shift < float(best["shift"])))):
			best = {"status":"placed","side":side,"box":box,"covered":covered,"occlusion":occlusion,"shift":shift,"clipped":extent != requested}
	return best

## Free-positioned Control only. Container-managed controls must be placed
## through their owning layout. Coordinates are in the parent's local space.
static func apply(control: Control, placement: Dictionary) -> bool:
	if control == null or control.get_parent() is Container or placement.get("status") != "placed" or not placement.get("box") is Rect2:
		return false
	var box: Rect2 = placement["box"]
	control.set_anchors_preset(Control.PRESET_TOP_LEFT)
	control.position = box.position
	control.size = box.size
	return true
