extends RefCounted
## Main-thread physics tick only. Sample a straight ground-following path for
## footprint support, height changes and upright capsule clearance.
const Queries = preload("res://runtime/physics_queries.gd")

static func capsule_cast(space: PhysicsDirectSpaceState3D, center: Vector3, motion: Vector3, radius: float, height: float, mask: int = 1, exclude: Array[RID] = []) -> Dictionary:
	if space == null or not center.is_finite() or not motion.is_finite() or not is_finite(radius) or not is_finite(height) or radius <= 0.0 or height < 2.0 * radius:
		return {"status": "invalid"}
	var shape := CapsuleShape3D.new()
	shape.height = height
	shape.radius = radius
	var query := PhysicsShapeQueryParameters3D.new()
	query.shape = shape
	query.transform = Transform3D(Basis.IDENTITY, center)
	query.collision_mask = mask
	query.exclude = exclude
	query.collide_with_areas = false
	if not space.intersect_shape(query, 1).is_empty():
		return {"status": "overlap", "safe_fraction": 0.0}
	if motion.length_squared() > 1.0e-12:
		query.motion = motion
		var fractions := space.cast_motion(query)
		if fractions.size() != 2:
			return {"status": "invalid"}
		if fractions[0] < 1.0:
			return {"status": "blocked", "safe_fraction": fractions[0], "unsafe_fraction": fractions[1]}
	query.motion = Vector3.ZERO
	query.transform = Transform3D(Basis.IDENTITY, center + motion)
	if not space.intersect_shape(query, 1).is_empty():
		return {"status": "blocked", "safe_fraction": null}
	return {"status": "clear", "safe_fraction": 1.0}

static func _footprint(space: PhysicsDirectSpaceState3D, at: Vector3, radius: float, up: float, down: float, max_slope: float, max_variation: float, mask: int, exclude: Array[RID]) -> Dictionary:
	var center := Queries.ground(space, at, up, down, max_slope, mask, exclude)
	if center["status"] != "walkable":
		return {"status": "unsupported", "reason": center["status"]}
	var p: Vector3 = center["position"]
	var highest: float = p.y
	var lowest: float = p.y
	# Include eight perimeter samples, not merely the center ray.
	for i: int in range(8):
		var angle: float = TAU * float(i) / 8.0
		var offset := Vector3(cos(angle), 0, sin(angle)) * radius
		var hit := Queries.ground(space, p + offset, up, down, max_slope, mask, exclude)
		if hit["status"] != "walkable":
			return {"status": "unsupported", "reason": hit["status"]}
		var contact: Vector3 = hit["position"]
		highest = maxf(highest, contact.y)
		lowest = minf(lowest, contact.y)
	if highest - lowest > max_variation:
		return {"status": "unsupported", "reason": "footprint_variation"}
	return {"status": "supported", "position": p, "highest": highest, "normal": center["normal"]}

static func path(space: PhysicsDirectSpaceState3D, start: Vector3, destination: Vector3, settings: Dictionary = {}, exclude: Array[RID] = []) -> Dictionary:
	var radius: float = settings.get("radius", 0.3)
	var height: float = settings.get("height", 1.8)
	var spacing: float = settings.get("spacing", 0.25)
	var up: float = settings.get("max_rise", 0.3)
	var down: float = settings.get("max_drop", 0.4)
	var slope: float = settings.get("max_slope", 40.0)
	var variation: float = settings.get("max_footprint_variation", 0.25)
	var clearance: float = settings.get("clearance", 0.05)
	var ground_mask: int = settings.get("ground_mask", 1)
	var obstacle_mask: int = settings.get("obstacle_mask", 2)
	var budget: int = settings.get("max_samples", 256)
	if space == null or not start.is_finite() or not destination.is_finite() or not is_finite(radius) or not is_finite(height) or not is_finite(spacing) or not is_finite(up) or not is_finite(down) or not is_finite(slope) or not is_finite(variation) or not is_finite(clearance) or radius <= 0.0 or height < radius * 2.0 or spacing <= 0.0 or up < 0.0 or down <= 0.0 or slope < 0.0 or slope > 90.0 or variation < 0.0 or clearance <= 0.0 or budget < 1 or budget > 4096:
		return {"status": "invalid", "samples": 0}
	var horizontal := Vector3(destination.x - start.x, 0.0, destination.z - start.z)
	if not is_finite(horizontal.length()) or horizontal.length() / spacing > float(budget - 1):
		return {"status": "budget", "samples": 0}
	var steps: int = ceili(horizontal.length() / spacing)
	var points := PackedVector3Array()
	var previous_center := Vector3.ZERO
	var y: float = start.y
	for i: int in range(steps + 1):
		var fraction: float = float(i) / float(maxi(1, steps))
		var at: Vector3 = start + horizontal * fraction
		at.y = y
		var support := _footprint(space, at, radius, up, down, slope, variation, ground_mask, exclude)
		if support["status"] != "supported":
			return {"status": "unsupported", "reason": support["reason"], "samples": i + 1, "points": points}
		var p: Vector3 = support["position"]
		if p.y - y > up + 0.001 or y - p.y > down + 0.001:
			return {"status": "unsupported", "reason": "height_change", "samples": i + 1, "points": points}
		var center := Vector3(p.x, float(support["highest"]) + height * 0.5 + clearance, p.z)
		var cast := capsule_cast(space, center if i == 0 else previous_center, Vector3.ZERO if i == 0 else center - previous_center, radius, height, obstacle_mask, exclude)
		if cast["status"] != "clear":
			return {"status": "blocked", "reason": cast["status"], "samples": i + 1, "points": points}
		points.append(p)
		previous_center = center
		y = p.y
	# Never accidentally accept a different floor with the same horizontal destination.
	if absf(y - destination.y) > clearance + 0.001:
		return {"status": "wrong_elevation", "samples": steps + 1, "points": points}
	return {"status": "clear", "samples": steps + 1, "points": points}
