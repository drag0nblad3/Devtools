extends RefCounted
## Main-thread physics queries. Call during a synchronized physics tick.
## No movement or gameplay permissions are inferred.

static func ground(space: PhysicsDirectSpaceState3D, at: Vector3, up: float, down: float, max_slope: float, mask: int = 1, exclude: Array[RID] = []) -> Dictionary:
	if space == null or not at.is_finite() or not is_finite(up) or not is_finite(down) or not is_finite(max_slope) or up < 0.0 or down <= 0.0 or max_slope < 0.0 or max_slope > 90.0:
		return {"status": "invalid"}
	var query := PhysicsRayQueryParameters3D.create(at + Vector3.UP * up, at - Vector3.UP * down, mask, exclude)
	query.collide_with_areas = false
	var hit := space.intersect_ray(query)
	if hit.is_empty():
		return {"status": "missing"}
	var normal: Vector3 = hit["normal"]
	var slope: float = rad_to_deg(acos(clampf(normal.dot(Vector3.UP), -1.0, 1.0)))
	return {"status": "walkable" if slope <= max_slope else "steep", "position": hit["position"], "normal": normal, "slope": slope, "rid": hit["rid"]}


static func sphere_cast(space: PhysicsDirectSpaceState3D, at: Vector3, motion: Vector3, radius: float, mask: int = 1, exclude: Array[RID] = []) -> Dictionary:
	if space == null or not at.is_finite() or not motion.is_finite() or not is_finite(radius) or radius <= 0.0:
		return {"status": "invalid"}
	var shape := SphereShape3D.new()
	shape.radius = radius
	var query := PhysicsShapeQueryParameters3D.new()
	query.shape = shape
	query.transform = Transform3D(Basis.IDENTITY, at)
	query.collision_mask = mask
	query.exclude = exclude
	query.collide_with_areas = false
	# cast_motion ignores objects already intersecting the initial shape.
	if not space.intersect_shape(query, 1).is_empty():
		return {"status": "overlap", "safe_fraction": 0.0, "unsafe_fraction": 0.0}
	if motion.is_zero_approx():
		return {"status": "clear", "safe_fraction": 1.0, "unsafe_fraction": 1.0}
	query.motion = motion
	var fractions := space.cast_motion(query)
	if fractions.size() != 2:
		return {"status": "invalid"}
	return {"status": "clear" if fractions[0] >= 1.0 else "blocked", "safe_fraction": fractions[0], "unsafe_fraction": fractions[1]}
