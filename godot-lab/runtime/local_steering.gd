extends RefCounted
## Bounded sampled velocities. World-side adapters supply only perceived neighbors.
static func closest_approach(offset: Vector2, relative_velocity: Vector2, horizon: float) -> float:
	var vv: float = relative_velocity.length_squared()
	var t: float = 0.0 if vv == 0.0 else clampf(-offset.dot(relative_velocity) / vv, 0.0, horizon)
	return (offset + relative_velocity * t).length()

static func steer(position: Vector2, velocity: Vector2, radius: float, preferred: Vector2, neighbors: Array[Dictionary], horizon: float = 1.0, dt: float = 0.1, max_speed: float = 1.0, max_acceleration: float = 10.0, max_neighbors: int = 32, angles: int = 12, margin: float = 0.05) -> Dictionary:
	if not position.is_finite() or not velocity.is_finite() or not preferred.is_finite() or not is_finite(radius) or radius < 0.0 or not is_finite(horizon) or horizon <= 0.0 or not is_finite(dt) or dt <= 0.0 or not is_finite(max_speed) or max_speed < 0.0 or not is_finite(max_acceleration) or max_acceleration < 0.0 or not is_finite(margin) or margin < 0.0 or max_neighbors < 1 or max_neighbors > 1024 or angles < 4 or angles > 64 or neighbors.size() > 100000:
		return {"status":"invalid"}
	var near: Array[Dictionary] = []
	var seen: Dictionary = {}
	for n: Dictionary in neighbors:
		var id: Variant = n.get("id")
		var at: Variant = n.get("position")
		var v: Variant = n.get("velocity")
		var r: Variant = n.get("radius")
		if not id is String or id.is_empty() or seen.has(id) or not at is Vector2 or not at.is_finite() or not v is Vector2 or not v.is_finite() or not (r is float or r is int) or not is_finite(float(r)) or float(r) < 0.0:
			return {"status":"invalid"}
		seen[id] = true
		var offset: Vector2 = at - position
		var combined: float = radius + float(r) + margin
		near.append({"id":id,"offset":offset,"velocity":v,"radius":combined,"gap":offset.length()-combined})
	near.sort_custom(func(a: Dictionary,b: Dictionary) -> bool: return a["gap"] < b["gap"] or (a["gap"] == b["gap"] and a["id"] < b["id"]))
	var truncated: bool = near.size() > max_neighbors
	if truncated:
		near.resize(max_neighbors)
	var target: Vector2 = preferred.limit_length(max_speed)
	var base: float = target.angle() if not target.is_zero_approx() else 0.0
	var samples: Array[Vector2] = [target,Vector2.ZERO,velocity.limit_length(max_speed)]
	for speed: float in [1.0,0.5]:
		for j: int in range(angles):
			samples.append(Vector2.from_angle(base + TAU * float(j) / float(angles)) * speed * max_speed)
	var best: Dictionary = {}
	var checks: int = 0
	for sample: Vector2 in samples:
		var change: Vector2 = (sample - velocity).limit_length(max_acceleration * dt)
		var candidate: Vector2 = velocity + change
		var risk: float = 0.0
		var conflict: bool = false
		var clearance: float = INF
		for n: Dictionary in near:
			var offset: Vector2 = n["offset"]
			var relative: Vector2 = n["velocity"] - candidate
			var combined: float = n["radius"]
			var gap: float = closest_approach(offset,relative,horizon) - combined
			checks += 1
			clearance = minf(clearance,gap)
			if gap < 0.0:
				var start: float = n["gap"]
				var ending: float = (offset + relative*horizon).length()-combined
				if start < 0.0 and offset.dot(relative) >= 0.0 and ending > start:
					risk += maxf(0.0,-ending) + (-start)*0.05
				else:
					risk += 1.0-gap
					conflict = true
		var preference: float = candidate.distance_to(target) + 0.05 * change.length()
		if best.is_empty() or (not conflict and best["conflict"]) or (conflict == best["conflict"] and (risk < best["risk"]-1.0e-7 or (absf(risk-best["risk"]) <= 1.0e-7 and preference < best["preference"]))):
			best = {"velocity":candidate,"risk":risk,"conflict":conflict,"preference":preference,"clearance":clearance if not near.is_empty() else null}
	best["status"] = "budget" if truncated else ("conflict" if best["conflict"] else ("separating" if best["risk"] > 0.0 else "clear"))
	best["checks"] = checks
	best["neighbors"] = near.size()
	return best
