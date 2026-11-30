extends RefCounted
## Trusted world-side observer adapter. Return only visible facts.
## Call on a synchronized main-thread physics tick, not in a worker.
static func sense(space: PhysicsDirectSpaceState3D, origin: Vector3, forward: Vector3, candidates: Array[Dictionary], distance_limit: float, fov_degrees: float = 180.0, collision_mask: int = 1, exclude: Array[RID] = [], max_checks: int = 256) -> Dictionary:
	if space == null or not origin.is_finite() or not forward.is_finite() or forward.is_zero_approx() or not is_finite(distance_limit) or distance_limit < 0.0 or not is_finite(fov_degrees) or fov_degrees < 0.0 or fov_degrees > 360.0 or candidates.size() > 100000 or max_checks < 1 or max_checks > 100000:
		return {"status":"invalid"}
	var direction: Vector3 = forward.normalized()
	var threshold: float = cos(deg_to_rad(fov_degrees * 0.5))
	var observations: Array[Dictionary] = []
	var seen: Dictionary = {}
	var checks: int = 0
	var rays: int = 0
	for c: Dictionary in candidates:
		var id: Variant = c.get("id")
		var at: Variant = c.get("position")
		var facts: Variant = c.get("facts")
		if not id is String or id.is_empty() or seen.has(id) or not at is Vector3 or not at.is_finite() or not facts is Dictionary:
			return {"status":"invalid"}
		seen[id] = true
		if checks >= max_checks:
			return {"status":"budget","observations":observations,"checks":checks,"rays":rays}
		checks += 1
		var offset: Vector3 = at - origin
		var distance: float = offset.length()
		if distance > distance_limit or (distance > 0.0 and fov_degrees < 360.0 and offset.dot(direction) / distance < threshold - 1.0e-6):
			continue
		if distance > 0.000001:
			rays += 1
			var query := PhysicsRayQueryParameters3D.create(origin,at,collision_mask,exclude)
			query.collide_with_areas = false
			var hit := space.intersect_ray(query)
			# A visible target may be its own first collider.
			if not hit.is_empty() and hit["rid"] != c.get("rid", RID()):
				continue
		observations.append({"id":id,"position":at,"distance":distance,"facts":facts.duplicate(true)})
	return {"status":"complete","observations":observations,"checks":checks,"rays":rays}
