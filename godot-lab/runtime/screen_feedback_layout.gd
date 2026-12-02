extends RefCounted
## Priority packing for measured floating controls in one parent coordinate
## system. No world projection, gameplay visibility policy or hit testing.
static func _earlier(a: Dictionary, b: Dictionary) -> bool:
	if a.get("priority",0) != b.get("priority",0):
		return a.get("priority",0) > b.get("priority",0)
	return str(a["id"]) < str(b["id"])

static func place(viewport: Rect2, labels: Array[Dictionary], obstacles: Array[Rect2] = [], gap: float = 3.0, lanes: int = 6, max_checks: int = 100000) -> Dictionary:
	if not viewport.has_area() or not viewport.position.is_finite() or not viewport.size.is_finite() or labels.size() > 10000 or obstacles.size() > 10000 or not is_finite(gap) or gap < 0.0 or lanes < 1 or lanes > 100 or max_checks < 0 or max_checks > 10000000:
		return {"status":"invalid"}
	var seen: Dictionary = {}
	for label: Dictionary in labels:
		if not label.get("id") is String or str(label["id"]).is_empty() or seen.has(label["id"]) or not label.get("anchor") is Vector2 or not label.get("size") is Vector2 or not label.get("priority",0) is int:
			return {"status":"invalid"}
		var anchor: Vector2 = label["anchor"]
		var extent: Vector2 = label["size"]
		if not anchor.is_finite() or not extent.is_finite() or extent.x <= 0.0 or extent.y <= 0.0:
			return {"status":"invalid"}
		seen[label["id"]] = true
	var ordered: Array[Dictionary] = labels.duplicate()
	ordered.sort_custom(_earlier)
	var occupied: Array[Rect2] = obstacles.duplicate()
	for r: Rect2 in occupied:
		if not r.position.is_finite() or not r.size.is_finite() or r.size.x < 0.0 or r.size.y < 0.0:
			return {"status":"invalid"}
	var placed: Dictionary = {}
	var hidden: Array[String] = []
	var checks: int = 0
	for label: Dictionary in ordered:
		var anchor: Vector2 = label["anchor"]
		var extent: Vector2 = label["size"]
		var id: String = label["id"]
		if extent.x <= viewport.size.x and extent.y <= viewport.size.y:
			var x := clampf(anchor.x-extent.x*0.5,viewport.position.x,viewport.end.x-extent.x)
			for lane: int in lanes:
				var y := anchor.y-extent.y-gap-lane*(extent.y+gap)
				var r := Rect2(Vector2(x,y),extent)
				if not viewport.encloses(r):
					continue
				var blocked := false
				for o: Rect2 in occupied:
					checks += 1
					if checks > max_checks:
						return {"status":"budget"}
					if r.grow(gap).intersects(o):
						blocked = true
						break
				if not blocked:
					placed[id] = r
					occupied.append(r)
					break
		if not placed.has(id):
			hidden.append(id)
	return {"status":"complete","placed":placed,"hidden":hidden,"checks":checks}

## Explicit free-positioned controls only. No mutation on an invalid plan.
static func apply(controls: Dictionary, plan: Dictionary) -> bool:
	if plan.get("status") != "complete" or not plan.get("placed") is Dictionary or not plan.get("hidden") is Array:
		return false
	for id: Variant in controls:
		var c: Variant = controls[id]
		if not c is Control or c.get_parent() is Container or (not plan["placed"].has(id) and not plan["hidden"].has(id)):
			return false
		if plan["placed"].has(id) and not plan["placed"][id] is Rect2:
			return false
	for id: Variant in controls:
		var c: Control = controls[id]
		c.mouse_filter = Control.MOUSE_FILTER_IGNORE
		c.visible = plan["placed"].has(id)
		if c.visible:
			var r: Rect2 = plan["placed"][id]
			c.set_anchors_preset(Control.PRESET_TOP_LEFT)
			c.position = r.position
			c.size = r.size
	return true
