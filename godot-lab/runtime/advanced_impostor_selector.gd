extends RefCounted
## Native view choice; directions are in the same object-local coordinate frame.
static func choose(direction: Vector3, views: Array, current: String = "", hysteresis: float = 0.0) -> Dictionary:
	if not direction.is_finite() or direction.length_squared() <= 0.0 or views.is_empty() or views.size() > 10000 or not is_finite(hysteresis) or hysteresis < 0.0 or hysteresis > PI:
		return {"status":"invalid"}
	var normalized := direction.normalized()
	var best_id: String = ""
	var best_angle: float = INF
	var old_angle: float = INF
	var seen: Dictionary = {}
	for v: Variant in views:
		if not v is Dictionary or not v.get("id") is String or String(v["id"]).is_empty() or seen.has(v["id"]) or not v.get("direction") is Vector3:
			return {"status":"invalid"}
		var axis: Vector3 = v["direction"]
		if not axis.is_finite() or axis.length_squared() <= 0.0:
			return {"status":"invalid"}
		var key: String = v["id"]
		seen[key] = true
		var angle: float = acos(clampf(normalized.dot(axis.normalized()),-1.0,1.0))
		if angle < best_angle or (angle == best_angle and key < best_id):
			best_angle = angle
			best_id = key
		if key == current:
			old_angle = angle
	if not current.is_empty() and not seen.has(current):
		return {"status":"invalid"}
	var selected: String = best_id
	var selected_angle: float = best_angle
	if not current.is_empty() and old_angle <= best_angle + hysteresis:
		selected = current
		selected_angle = old_angle
	return {"status":"complete","id":selected,"best":best_id,"angle":selected_angle,"changed":selected != current}
