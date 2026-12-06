extends RefCounted
## Apply already-authorized world-space point forces to a rigid body for
## one physics step. Call every step with refreshed actual contact positions.
static func apply(body: RigidBody3D, loads: Array, max_total_force: float) -> bool:
	if not is_instance_valid(body) or not body.is_inside_tree() or body.freeze or not is_finite(max_total_force) or max_total_force < 0.0 or max_total_force > 1.0e9 or loads.size() > 32:
		return false
	var seen: Dictionary = {}
	var total: float = 0.0
	for load: Variant in loads:
		if not load is Dictionary or not load.get("id") is String or String(load["id"]).is_empty() or seen.has(load["id"]) or not load.get("position") is Vector3 or not load.get("force") is Vector3:
			return false
		var position: Vector3 = load["position"]
		var force: Vector3 = load["force"]
		if not position.is_finite() or not force.is_finite() or position.distance_to(body.global_position)>1000.0:
			return false
		total += force.length()
		if total > max_total_force or not is_finite(total):
			return false
		seen[load["id"]] = true
	for load: Dictionary in loads:
		body.apply_force(load["force"],load["position"]-body.global_position)
	return true
